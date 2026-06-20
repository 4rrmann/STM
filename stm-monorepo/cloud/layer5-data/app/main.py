"""Layer 5 backend — DAL + REST/WebSocket API (system of record).

Kunal & Palak have a fuller build (10 screens + design system + simulator); this is
the monorepo home for the backend service. Live state in Redis, durable history +
append-only audit in Postgres/Timescale. Every screen renders stm.l5.snapshot.v1.
"""
from fastapi import FastAPI
from stm_contracts import L5Snapshot, FallbackPlan, FallbackPlanItem

app = FastAPI(title="STM Layer 5 — Data, Logging & Analytics")


@app.get("/health")
def health():
    return {"status": "ok", "layer": "L5"}


# --- Ingest: upstream layers POST their stm.* payloads here (or via the bus) ---
@app.post("/api/v1/ingest/{message_type}")
def ingest(message_type: str, payload: dict):
    # validate against contracts, write Redis (hot) + Postgres (history/audit)
    return {"accepted": message_type}


# --- Snapshots: the one shape every dashboard renders ---
@app.get("/api/v1/intersections/{intersection_id}/live", response_model=L5Snapshot)
def live(intersection_id: str):
    # build from Redis junction:{id}:state -> stm.l5.snapshot.v1
    return L5Snapshot(intersection_id=intersection_id, active_phase="NS",
                      plan_type="MAX_PRESSURE", congestion_score=0.0, approaches=[])


# --- Fallback timing plan that Layer 3 reads when perception is degraded ---
@app.get("/fallback-plan", response_model=FallbackPlan)
def fallback_plan(intersection_id: str):
    return FallbackPlan(intersection_id=intersection_id, plans=[
        FallbackPlanItem(phase="NS", recommended_green_s=45, historical_demand=60),
        FallbackPlanItem(phase="EW", recommended_green_s=30, historical_demand=40),
    ])
