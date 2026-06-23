from __future__ import annotations

from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field, HttpUrl

AgentName = Literal["finance", "customer", "competitor", "operations", "risk"]
Option = Literal[0, 5, 10]


class EvidenceCitation(BaseModel):
    id: str
    label: str
    value: str
    quality: float = Field(ge=0, le=1)


class DecisionTemplate(StrEnum):
    PRICING = "pricing"
    EXPANSION = "market_expansion"
    LAUNCH = "product_launch"


class SimulationStatus(StrEnum):
    QUEUED = "queued"
    RESEARCHING = "researching"
    AWAITING_RESEARCH_APPROVAL = "awaiting_research_approval"
    ANALYZING = "analyzing"
    DEBATING = "debating"
    SYNTHESIZING = "synthesizing"
    COMPLETE = "complete"
    PARTIAL = "partial"
    FAILED = "failed"


class CompanyIdentity(BaseModel):
    legal_name: str
    ticker: str | None = None
    exchange: str | None = None
    official_website: str
    investor_relations_url: str | None = None
    geography: str | None = None
    confidence: float = Field(default=.7, ge=0, le=1)
    evidence_url: str | None = None


class CompanyResolveRequest(BaseModel):
    query: str = Field(min_length=2, max_length=200)


class CompanyResolveResponse(BaseModel):
    candidates: list[CompanyIdentity]
    provider: str


class DecisionOption(BaseModel):
    id: str
    label: str
    description: str
    intensity: float = Field(default=0, ge=0, le=1)


class ResearchSource(BaseModel):
    id: str
    url: str
    title: str
    domain: str
    source_type: Literal["regulator", "official", "news", "industry", "other"]
    description: str = ""
    headline: str = ""
    summary: str = ""
    published_at: str | None = None
    retrieved_at: str
    excerpt: str = Field(default="", max_length=1200)
    content_hash: str
    quality: float = Field(ge=0, le=1)
    selected: bool = True


class EvidenceClaim(BaseModel):
    id: str
    text: str
    source_ids: list[str]
    topic: str
    status: Literal["confirmed", "conflicting", "estimated", "user_supplied"]
    confidence: float = Field(ge=0, le=1)
    quality: float = Field(ge=0, le=1)
    value: float | str | None = None
    unit: str | None = None


class MissingInput(BaseModel):
    id: str
    label: str
    description: str
    required_for: str
    unit: str | None = None


class UserAssumption(BaseModel):
    input_id: str
    label: str
    value: float | str
    unit: str | None = None


class ResearchBundle(BaseModel):
    company: CompanyIdentity
    template: DecisionTemplate
    sources: list[ResearchSource]
    claims: list[EvidenceClaim]
    missing_inputs: list[MissingInput]
    conflicts: list[str] = []
    created_at: str
    frozen_at: str | None = None
    provider: str
    qualitative: bool = False


class OptionAssessment(BaseModel):
    option_id: str
    impact_score: float = Field(ge=-5, le=5)
    confidence: float = Field(ge=0, le=1)
    evidence_quality: float = Field(ge=0, le=1)
    metrics: dict[str, float | str | None] = {}
    rationale: str = Field(default="", max_length=600)
    assumptions: list[str] = []
    evidence_ids: list[str]
    risks: list[str]
    mitigations: list[str]


class AgentAnalysis(BaseModel):
    agent: AgentName
    title: str
    status: Literal["complete", "fallback", "failed"] = "complete"
    summary: str
    assessments: list[OptionAssessment]
    latency_ms: int = 0
    provider: str = "deterministic"


class Challenge(BaseModel):
    id: str
    topic: str
    challenger: AgentName
    target: AgentName
    option_id: str
    claim: str
    counterclaim: str
    evidence_ids: list[str]


class Rebuttal(BaseModel):
    challenge_id: str
    agent: AgentName
    position: Literal["defend", "revise", "withdraw"]
    response: str
    revised_impact_score: float | None = Field(default=None, ge=-5, le=5)
    concession: str | None = None
    evidence_ids: list[str]


class OptionScore(BaseModel):
    option_id: str
    label: str
    total: float
    contributions: dict[str, float]
    metrics: dict[str, float | str | None] = {}


class StrategyRecommendation(BaseModel):
    recommended_option_id: str
    recommended_option_label: str
    strength: Literal["strong", "conditional"]
    scorecard: list[OptionScore]
    rationale: str
    dissenting_views: list[str]
    mitigations: list[str]
    change_conditions: list[str]
    evidence_ids: list[str]
    qualitative: bool = False


class ExecutiveDecision(BaseModel):
    action: Literal["accepted", "rejected", "conditional"]
    note: str = Field(default="", max_length=1000)
    decided_at: str


class TimelineEvent(BaseModel):
    sequence: int
    timestamp: str
    stage: str
    message: str
    agent: str | None = None
    metadata: dict[str, Any] = {}


class Simulation(BaseModel):
    id: str
    company: CompanyIdentity
    template: DecisionTemplate
    question: str
    inputs: dict[str, Any]
    options: list[DecisionOption]
    status: SimulationStatus
    created_at: str
    updated_at: str
    research: ResearchBundle | None = None
    assumptions: list[UserAssumption] = []
    analyses: list[AgentAnalysis] = []
    challenges: list[Challenge] = []
    rebuttals: list[Rebuttal] = []
    recommendation: StrategyRecommendation | None = None
    decision: ExecutiveDecision | None = None
    events: list[TimelineEvent] = []
    telemetry: dict[str, Any] = {}
    error: str | None = None


class CreateSimulationRequest(BaseModel):
    company: CompanyIdentity
    template: DecisionTemplate
    question: str = Field(min_length=5, max_length=1000)
    inputs: dict[str, Any]


class CreateSimulationResponse(BaseModel):
    id: str
    status: SimulationStatus


class ResearchApprovalRequest(BaseModel):
    selected_source_ids: list[str]
    assumptions: list[UserAssumption] = []
    continue_qualitatively: bool = False


class DecisionRequest(BaseModel):
    action: Literal["accepted", "rejected", "conditional"]
    note: str = Field(default="", max_length=1000)
