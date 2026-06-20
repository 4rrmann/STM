# Layer 5 — Data, Logging & Analytics (`cloud/layer5-data`)

**Language:** Python (FastAPI + PostgreSQL/PostGIS + Redis) · **Domain:** Data + UX · **System:** 2
**Owners:** Kunal & Palak

The system of record and the human-facing surface. Stores everything the lower layers
sense and decide, serves it back through one DAL, and closes the fail-safe loop
(historical fallback plan that Layer 3 reads when perception is degraded).

> The team already has a fuller build (10 screens, design system, live simulator). This
> folder is the monorepo home for the **backend service**; drop the existing backend here.

## Consumes (ingest)
`stm.l2.detection.v1`, `stm.l3.decision.v1`, `stm.l4.controller.v1`, `stm.sec.audit.v1`

## Produces
`stm.l5.snapshot.v1` (REST + WS to dashboards) · `stm.l5.fallback-plan.v1` (GET `/fallback-plan` to Layer 3)

## Run
```bash
pip install -r requirements.txt && pip install -e ../../contracts/python
uvicorn app.main:app --reload --port 8005
```
Bring up Postgres + Redis with `docker compose -f ../../infra/docker-compose.yml up -d`.
