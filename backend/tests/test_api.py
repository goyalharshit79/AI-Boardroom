from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_identity_research_approval_and_decision_flow():
    health = client.get("/api/health")
    assert health.status_code == 200
    assert "firecrawl_configured" in health.json()

    resolved = client.post("/api/companies/resolve", json={"query": "NVIDIA"})
    assert resolved.status_code == 200
    company = resolved.json()["candidates"][0]
    assert company["ticker"] == "NVDA"

    created = client.post("/api/simulations", json={
        "company": company,
        "template": "pricing",
        "question": "Should NVIDIA increase enterprise software prices by 10%?",
        "inputs": {"product": "Enterprise AI software", "proposed_change_pct": 10},
    })
    assert created.status_code == 202
    simulation_id = created.json()["id"]

    researched = client.get(f"/api/simulations/{simulation_id}").json()
    assert researched["status"] == "awaiting_research_approval"
    research = client.get(f"/api/simulations/{simulation_id}/research")
    assert research.status_code == 200
    source_ids = [source["id"] for source in research.json()["sources"]]

    approved = client.post(f"/api/simulations/{simulation_id}/research-approval", json={
        "selected_source_ids": source_ids,
        "assumptions": [
            {"input_id": "baseline_revenue", "label": "Baseline revenue", "value": 100000000, "unit": "USD"},
            {"input_id": "gross_margin", "label": "Gross margin", "value": 80, "unit": "%"},
            {"input_id": "retention_change", "label": "Retention change", "value": 4, "unit": "%"},
        ],
        "continue_qualitatively": False,
    })
    assert approved.status_code == 202
    result = client.get(f"/api/simulations/{simulation_id}").json()
    assert result["status"] == "complete"
    assert result["research"]["frozen_at"]
    assert len(result["analyses"]) == 5

    decision = client.post(f"/api/simulations/{simulation_id}/decision", json={
        "action": "conditional", "note": "Start with a measured pilot.",
    })
    assert decision.status_code == 200
    assert decision.json()["decision"]["action"] == "conditional"


def test_missing_inputs_require_assumptions_or_qualitative_mode():
    company = client.post("/api/companies/resolve", json={"query": "Northstar"}).json()["candidates"][0]
    created = client.post("/api/simulations", json={
        "company": company,
        "template": "product_launch",
        "question": "Should Northstar launch a new agent platform?",
        "inputs": {"product": "Agent platform", "launch_scope": "Mid-market"},
    }).json()
    simulation = client.get(f"/api/simulations/{created['id']}").json()
    source_ids = [source["id"] for source in simulation["research"]["sources"]]
    rejected = client.post(f"/api/simulations/{created['id']}/research-approval", json={
        "selected_source_ids": source_ids, "assumptions": [], "continue_qualitatively": False,
    })
    assert rejected.status_code == 422
