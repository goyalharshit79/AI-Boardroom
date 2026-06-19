from __future__ import annotations

import asyncio
import json
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from .calculators import build_options
from .config import settings
from .models import (
    CompanyResolveRequest,
    CompanyResolveResponse,
    CreateSimulationRequest,
    CreateSimulationResponse,
    DecisionRequest,
    EvidenceClaim,
    ExecutiveDecision,
    ResearchApprovalRequest,
    ResearchBundle,
    Simulation,
    SimulationStatus,
)
from .providers import get_provider
from .research import get_research_provider
from .store import SimulationStore
from .workflow import BoardroomWorkflow

app = FastAPI(title="AI Boardroom API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

store = SimulationStore(settings.database_path)
narrative_provider = get_provider(settings)
research_provider = get_research_provider(settings, narrative_provider)
workflow = BoardroomWorkflow(store, research_provider, narrative_provider)


def timestamp() -> str:
    return datetime.now(UTC).isoformat()


@app.get("/api/health")
def health() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "nvidia_nim_configured": bool(settings.nvidia_api_key and settings.use_nim),
        "firecrawl_configured": bool(settings.firecrawl_api_key),
        "research_provider": research_provider.name,
        "model": settings.nvidia_model,
    }


@app.post("/api/companies/resolve", response_model=CompanyResolveResponse)
async def resolve_company(request: CompanyResolveRequest) -> CompanyResolveResponse:
    candidates = await research_provider.resolve_company(request.query)
    return CompanyResolveResponse(candidates=candidates, provider=research_provider.name)


@app.post("/api/simulations", response_model=CreateSimulationResponse, status_code=202)
async def create_simulation(
    request: CreateSimulationRequest, background_tasks: BackgroundTasks,
) -> CreateSimulationResponse:
    current = timestamp()
    simulation = Simulation(
        id=str(uuid4()), company=request.company, template=request.template,
        question=request.question, inputs=request.inputs,
        options=build_options(request.template, request.inputs),
        status=SimulationStatus.QUEUED, created_at=current, updated_at=current,
    )
    store.save(simulation)
    background_tasks.add_task(workflow.run_research, simulation.id)
    return CreateSimulationResponse(id=simulation.id, status=simulation.status)


@app.get("/api/simulations/{simulation_id}", response_model=Simulation)
def get_simulation(simulation_id: str) -> Simulation:
    simulation = store.get(simulation_id)
    if not simulation:
        raise HTTPException(status_code=404, detail="Simulation not found")
    return simulation


@app.get("/api/simulations/{simulation_id}/research", response_model=ResearchBundle)
def get_research(simulation_id: str) -> ResearchBundle:
    simulation = store.get(simulation_id)
    if not simulation or not simulation.research:
        raise HTTPException(status_code=404, detail="Research not ready")
    return simulation.research


@app.post("/api/simulations/{simulation_id}/research-approval", response_model=Simulation, status_code=202)
async def approve_research(
    simulation_id: str, request: ResearchApprovalRequest, background_tasks: BackgroundTasks,
) -> Simulation:
    simulation = store.get(simulation_id)
    if not simulation or not simulation.research:
        raise HTTPException(status_code=404, detail="Research not found")
    if simulation.status != SimulationStatus.AWAITING_RESEARCH_APPROVAL:
        raise HTTPException(status_code=409, detail="Simulation is not awaiting research approval")
    selected = set(request.selected_source_ids)
    if not selected:
        raise HTTPException(status_code=422, detail="Select at least one source")
    known_sources = {source.id for source in simulation.research.sources}
    if not selected.issubset(known_sources):
        raise HTTPException(status_code=422, detail="Unknown source selected")
    for source in simulation.research.sources:
        source.selected = source.id in selected
    simulation.assumptions = request.assumptions
    for index, assumption in enumerate(request.assumptions, 1):
        simulation.research.claims.append(EvidenceClaim(
            id=f"UA-{index:03}", text=f"{assumption.label}: {assumption.value} {assumption.unit or ''}".strip(),
            source_ids=[], topic=assumption.input_id, status="user_supplied",
            confidence=1, quality=.8, value=assumption.value, unit=assumption.unit,
        ))
    supplied = {item.input_id for item in request.assumptions}
    unresolved = [item for item in simulation.research.missing_inputs if item.id not in supplied]
    if unresolved and not request.continue_qualitatively:
        raise HTTPException(status_code=422, detail="Supply missing inputs or continue qualitatively")
    simulation.research.missing_inputs = unresolved
    simulation.research.qualitative = bool(unresolved) or request.continue_qualitatively
    simulation.research.frozen_at = timestamp()
    simulation.status = SimulationStatus.QUEUED
    simulation.updated_at = timestamp()
    store.save(simulation)
    background_tasks.add_task(workflow.run_analysis, simulation.id)
    return simulation


@app.get("/api/simulations/{simulation_id}/events")
async def simulation_events(simulation_id: str) -> StreamingResponse:
    if not store.get(simulation_id):
        raise HTTPException(status_code=404, detail="Simulation not found")

    async def stream():
        sent = 0
        terminal = {
            SimulationStatus.AWAITING_RESEARCH_APPROVAL,
            SimulationStatus.COMPLETE, SimulationStatus.PARTIAL, SimulationStatus.FAILED,
        }
        while True:
            simulation = store.get(simulation_id)
            if not simulation:
                break
            for event in simulation.events[sent:]:
                yield f"event: timeline\ndata: {event.model_dump_json()}\n\n"
                sent += 1
            if simulation.status in terminal:
                yield f"event: done\ndata: {json.dumps({'status': simulation.status.value})}\n\n"
                break
            yield ": keep-alive\n\n"
            await asyncio.sleep(.4)

    return StreamingResponse(stream(), media_type="text/event-stream")


@app.post("/api/simulations/{simulation_id}/decision", response_model=Simulation)
def save_decision(simulation_id: str, request: DecisionRequest) -> Simulation:
    simulation = store.get(simulation_id)
    if not simulation:
        raise HTTPException(status_code=404, detail="Simulation not found")
    if simulation.status != SimulationStatus.COMPLETE:
        raise HTTPException(status_code=409, detail="Recommendation is not complete")
    simulation.decision = ExecutiveDecision(
        action=request.action, note=request.note, decided_at=timestamp(),
    )
    simulation.updated_at = timestamp()
    store.save(simulation)
    return simulation
