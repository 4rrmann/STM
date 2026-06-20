# STM — Smart Traffic Management System

A city-scale platform that senses road conditions, optimizes traffic-signal timing in real
time, and provides a secure emergency **Green Corridor** — organized as five layers and two
cross-cutting spines over a deterministic safety core.

> **Naming.** The *system* is **STM**. **GatiShakti / ATMS Delhi** is the product/deployment
> brand (used in the UI + design system). Repo: `stm-monorepo`.

This is a **polyglot monorepo**: TypeScript for the decision/control engines and the
frontend, Python for perception, the AI models, the Layer 5 backend, and security. Every
cross-layer message is defined once in [`contracts/`](contracts/).

---

## Repo map

```
stm-monorepo/
├── contracts/                 ⭐ single source of truth — every cross-layer message
│   ├── schemas/  examples/  typescript/  python/  test/
├── edge/                      System 1 — physical, edge, automatic
│   ├── layer1-perception/     (Python)  camera + EMV telemetry ingest
│   ├── layer2-processing/     (Python)  YOLOv8/OpenCV: detection, density, ANPR, parking
│   ├── layer3-decision/       (TS)      max-pressure · corridor · safety · resilience
│   └── layer4-control/        (TS)      actuation · DAL · MQTT bus · heartbeat
├── cloud/                     System 2 — digital, apps, on-demand
│   ├── layer5-data/           (Python)  FastAPI + Postgres/PostGIS + Redis (system of record)
│   └── applications/          (React)   design-system · control-center · public-app
├── security/                  (Python)  spine A — issue/validate corridor tokens
├── infra/                     docker-compose: Postgres + Redis + MQTT
├── docs/                      architecture, analysis, integration, Layer 1 design
└── .github/                   CI (TS + Python + contract gate), CODEOWNERS, PR template
```

## Architecture in one paragraph

Two cooperating systems share one database. **System 1** (Layers 1–4) runs on the edge
with no human in the loop: cameras → CV detection → a max-pressure optimizer guarded by a
**deterministic Safety Supervisor** → signal hardware via a protocol-agnostic adapter.
**System 2** (Layer 5) is the human-facing side: dashboards, EMVS dispatch, enforcement,
analytics, and a public app. The one place System 2 drives System 1 is the **EMVS
green-corridor request** — a signed, time-bound, route-scoped token. Two spines cut across
all layers: **Security & Trust** and **Connectivity & Resilience**. Full detail in
[`docs/LAYERS_OVERVIEW.md`](docs/LAYERS_OVERVIEW.md) and [`docs/INTEGRATION.md`](docs/INTEGRATION.md).

## Quickstart

```bash
# 1) contracts + TS workspaces
make setup                      # = pnpm install + pip install -e contracts/python

# 2) prove the contracts are consistent
make contracts                  # validates every example payload against its schema

# 3) see the decision engine run (safety gate + smog fallback live)
make l3                         # CYCLE_MS=3000 — Layer 3 orchestrator loop

# 4) see the actuator run the timing sequence
make l4                         # green → yellow(5s) → all-red(2s) → status

# 5) bring up the integration stack (Postgres + Redis + MQTT)
make infra-up
```

New here? Read **[`SETUP.md`](SETUP.md)** (full setup + GitHub init) and
**[`CONTRIBUTING.md`](CONTRIBUTING.md)** (branching + merge order + contract discipline).
What changed from the original proposal and why is in
**[`docs/REPO_ANALYSIS.md`](docs/REPO_ANALYSIS.md)**.
