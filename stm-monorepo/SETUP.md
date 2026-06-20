# Setup guide — STM monorepo

Everything needed to go from a fresh clone to a running system, and from this scaffold to a
live GitHub repo your team can contribute to. Follow it top to bottom the first time.

---

## 1. Prerequisites

| Tool | Version | For |
|---|---|---|
| **Node.js** | 20 (see `.nvmrc`) | Layer 3, Layer 4, frontend |
| **pnpm** | 9+ | TS workspaces (`npm i -g pnpm`) |
| **Python** | 3.11+ | Layer 1, Layer 2, Layer 5 backend, security |
| **Docker** + Compose | recent | Postgres/PostGIS + Redis + MQTT |
| **git** | any | version control |

> Apple Silicon / Windows are fine. The TS demos and the contract validator need **no**
> Docker — Docker is only for the integration stack (DB/Redis/broker).

---

## 2. Get the code & install

```bash
git clone <your-remote-url> stm-monorepo
cd stm-monorepo

# TypeScript workspaces (contracts/typescript, layer3, layer4, frontend)
pnpm install

# Shared Python contracts (editable) — used by L1, L2, L5, security
pip install -e contracts/python
```

`make setup` does both of the above in one go.

---

## 3. Verify the contracts (do this first, always)

The contracts are the spine of the whole project. Before writing or integrating anything:

```bash
make contracts
# or:  python contracts/test/validate_examples.py
```

Expected: `[ OK ]` for all eight messages and `All contracts valid.` If this fails, your
schema and your example payload disagree — fix that before anything else.

---

## 4. Run the demos (no hardware, no DB needed)

### Layer 3 — the decision engine
```bash
make l3
# = CYCLE_MS=3000 pnpm --filter layer3-decision dev
```
You'll see a cycle every 3s: sense → (resilience confidence gate) → optimize **or** green
corridor → **safety gate** → actuate. To reproduce the chaos tests:
- **Smog fallback:** in `edge/layer3-decision/src/mocks/mock-generator.ts` set
  `forcedConfidence = 0.5` → the Resilience module hijacks to historical timings.
- **Emergency path:** set `emergencyProbability = 1` → every cycle opens a Green Corridor.
- **Safety block:** the Safety Supervisor blocks any plan that conflicts with the currently
  green phase and forces `SAFE_DEFAULT`.

### Layer 4 — the actuator
```bash
make l4
# = CLEARANCE_SCALE_MS=200 pnpm --filter layer4-control dev
```
Runs one mock `stm.l3.actuation.v1` through the strict sequence: **green → yellow (5s) →
all-red (2s)**, writes PENDING→EXECUTED via the DAL, and prints the `stm.l4.controller.v1`
status. (`CLEARANCE_SCALE_MS` shrinks the seconds so the demo is quick.)

### Layer 2 / Layer 5 (Python services)
```bash
# Layer 2 AI service
cd edge/layer2-processing && pip install -r requirements.txt
uvicorn layer2.service:app --reload --port 8002   # run from src/

# Layer 5 backend
cd cloud/layer5-data && pip install -r requirements.txt
uvicorn app.main:app --reload --port 8005
```

---

## 5. Bring up the integration stack

```bash
make infra-up      # docker compose: Postgres/PostGIS :5432, Redis :6379, MQTT :1883/:9001
make infra-down    # stop it
```

Layer 4 publishes to the MQTT broker; Layer 5 uses Postgres (history/audit) + Redis (live
state). Default DB creds are `stm/stm` (see `infra/docker-compose.yml`) — override via env
in real deployments.

---

## 6. Per-layer toolchain cheat-sheet

| Layer | Install | Run | Typecheck/Lint |
|---|---|---|---|
| L1 Perception | `pip install -r requirements.txt` | import test | `ruff check` |
| L2 Processing | `pip install -r requirements.txt` | `uvicorn layer2.service:app` | `ruff check` |
| L3 Decision | `pnpm install` | `pnpm --filter layer3-decision dev` | `pnpm --filter layer3-decision typecheck` |
| L4 Control | `pnpm install` | `pnpm --filter layer4-control dev` | `pnpm --filter layer4-control typecheck` |
| L5 Backend | `pip install -r requirements.txt` | `uvicorn app.main:app` | `ruff check` |
| Security | `pip install -e ../contracts/python` | import test | `ruff check` |

---

## 7. Initialize the GitHub repo (team lead — do this once)

```bash
# from the repo root
git init -b main
git add .
git commit -m "chore: scaffold STM monorepo (contracts, 5 layers, 2 spines, CI)"

# create the repo on GitHub (UI or gh CLI), then:
git remote add origin git@github.com:<org-or-user>/stm-monorepo.git
git push -u origin main
```

### Protect `main` (Settings → Branches → Add rule)
1. **Require a pull request before merging** — and **require approvals: 1**.
2. **Require review from Code Owners** (this activates `.github/CODEOWNERS`).
3. **Require status checks to pass:** select `Contract validation`, `TypeScript`, `Python`.
4. **Do not allow direct pushes to `main`.**

> **Before turning on Code Owners review:** open `.github/CODEOWNERS` and replace the
> placeholder handles (`@member1`, `@perception`, `@data-apps`, …) with real GitHub
> usernames — otherwise the rule can't resolve reviewers.

### Branch protection ↔ branching model
Developers branch with strict prefixes (`vision/ engine/ hardware/ cloud/ security/`) and
merge in the **safety-first order**. Full rules in `CONTRIBUTING.md`.

---

## 8. What CI enforces (`.github/workflows/ci.yml`)

Every PR runs three jobs:
- **Contract validation** — examples must match schemas; pydantic models must import.
- **TypeScript** — `pnpm -r typecheck` and `pnpm -r build` across all TS packages.
- **Python** — `ruff check` + `pytest` across the Python packages.

A PR cannot merge to `main` until all three are green (once you select them as required
checks in step 7).

---

## 9. Troubleshooting

| Symptom | Fix |
|---|---|
| `make contracts` fails | Your `examples/*.json` doesn't match `schemas/*.schema.json`. Read the `[FAIL]` line — it names the field. |
| `@stm/contracts` not found in TS | Run `pnpm install` at the root so the workspace link resolves. |
| `import stm_contracts` fails in Python | `pip install -e contracts/python` (re-run after pulling contract changes). |
| Layer 3 loop feels slow | It's the 30s prod cadence — use `CYCLE_MS=3000` (that's what `make l3` does). |
| Docker DB won't start | Port 5432/6379/1883 already in use — stop the conflicting service or change ports in `infra/docker-compose.yml`. |
| CODEOWNERS review never triggers | You still have placeholder handles — put real GitHub usernames in `.github/CODEOWNERS`. |

---

## 10. First-week checklist for a new contributor

- [ ] `make setup && make contracts` both succeed.
- [ ] Ran `make l3` and `make l4` and watched the logs.
- [ ] Read `docs/REPO_ANALYSIS.md` (decisions) and your layer's README.
- [ ] Know your branch prefix and the merge order (`CONTRIBUTING.md`).
- [ ] Know which `stm.*` contract(s) your layer produces and consumes.
