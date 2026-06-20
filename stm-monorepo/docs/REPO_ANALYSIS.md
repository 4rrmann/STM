# Repo analysis & finalization decisions

This is the "analyse it better" record: how the teammate's GitHub proposal was reconciled
against all five layer ideation docs, every mismatch that was found, the decision taken,
and the few items the team still needs to ratify. Read this once before contributing.

---

## 1. Is the teammate's proposal sound? Mostly yes — adopted with extensions

The teammate's monorepo plan is good and most of it is kept verbatim:

**Kept as-is**
- 5-layer folder split under `edge/` + `cloud/`, plus `shared-contracts` (renamed `contracts/`).
- Strict branch prefixes: `vision/`, `engine/`, `hardware/`, `cloud/`.
- Integration funnel / merge order: **Safety-Hardware → Optimizer → Data**.
- CI gates: TS compiles, Python passes lint + tests, and a **contract-validation gate**.
- Mandatory peer review from a *separate* domain owner; protected `main`.
- The Layer 3 `src/` engine layout (`contracts/ mocks/ heuristics/ optimizer/ routing/ safety/ resilience/ orchestrator/`).

**Extended (gaps the proposal didn't cover)**
- Added a **`security/`** spine (token issuance/validation) — the proposal never placed it,
  yet Layer 5 explicitly receives `stm.sec.audit.v1` from it.
- Added **`infra/`** (Postgres/PostGIS + Redis + MQTT broker) — Layer 4 needs a broker and
  Layer 5 needs Postgres+Redis; nobody owned the local stack.
- Made the repo explicitly **polyglot** (see §2) rather than "NPM/Turborepo for both",
  because half the layers are Python.
- Promoted **`contracts/`** from "JSON + TS interfaces" to the **single source of truth**
  with JSON Schema + generated TS types + Python pydantic models + a CI validator.

---

## 2. Language reality: this is a polyglot monorepo

The proposal said "NPM workspaces or Turborepo to handle both Python and TypeScript." In
reality the layers split cleanly down language lines, so the repo uses **two toolchains**:

| Layer | Language | Tooling |
|---|---|---|
| L1 Perception | Python | venv + `requirements.txt` |
| L2 Processing | Python | venv + FastAPI |
| L3 Decision | **TypeScript** | pnpm workspace + tsx |
| L4 Control | **TypeScript** | pnpm workspace + tsx |
| L5 Data (backend) | Python | FastAPI + Postgres + Redis |
| L5 Apps (frontend) | **TypeScript/React** | pnpm workspace |
| Security spine | Python | venv |

**Decision:** pnpm workspaces + Turborepo drive the TypeScript packages; each Python
package is self-contained with its own deps and imports the shared `stm-contracts`
package. CI runs both toolchains in parallel jobs.

---

## 3. The big one: the contract vocabularies didn't match

Layer 3 and Layer 4 were written in **camelCase** (`junctionId`, `targetPhaseId`,
`durationSeconds`, `cryptographicToken`), while Layer 5 — the integration hub — defined
the wire in **snake_case, versioned `stm.*.vN`** (`intersection_id`, `vehicle_count`,
`occupancy`, …) and stated the one rule: *shared `intersection_id` + ISO-8601 UTC*.

Two vocabularies for the same messages is the #1 integration risk in this project.

**Decision:** the **wire is snake_case, versioned `stm.*.vN`** (Layer 5's format — it is
the system of record and already built around it). Internal code in a single language
package may keep its own casing, but **must serialize to/from the canonical shapes in
`contracts/` at every boundary.** Layer 3 ships boundary mappers
(`BEARING_TO_WIRE`, `approachToPhase`) for exactly this.

### 3.1 Field-name reconciliations applied

| Was (L3/L4 camelCase) | Now (canonical wire) |
|---|---|
| `junctionId` | `intersection_id` |
| `targetPhaseId: "NORTH"` | `phase: "NS"\|"EW"` + optional `target_approach: "N"…` |
| `durationSeconds` | `duration_s` |
| `clearanceIntervals.yellowSeconds` | `clearance.yellow_s` |
| `cryptographicToken` | `token` |
| `etaSeconds` | `eta_s` |
| `priorityClass` | `priority_class` |

### 3.2 Enum reconciliations applied

- **Bearings:** `NORTH/SOUTH/EAST/WEST` → **`N/S/E/W`** (Layer 5's wire). Layer 3 keeps the
  long form internally and maps at the edge.
- **Phases:** actuation targets a **phase pair** `NS`/`EW` (Layer 4/5 model), not a single
  bearing. Emergency keeps a `target_approach` that maps to its containing phase.

---

## 4. Scope overlap: who decides the green time?

Layer 2's model doc returns `recommended_green_time` (its "Adaptive Signal Timing" model).
But Layer 3 *is* the optimizer, and Layer 5 expects Layer 2 to send detection/density only.
Two layers computing green time is a real conflict.

**Decision:** **Layer 2 emits detection + density + confidence only**
(`stm.l2.detection.v1`). The green-time *decision* belongs to Layer 3. Layer 2's
`recommended_green_time` is dropped from the wire (it may stay as an internal sanity
heuristic, but nothing downstream reads it). This is noted in the Layer 2 README too.

---

## 5. Member-ownership inconsistency inside the Layer 3 doc

The Final Flow doc numbers its members two different ways:

- **Prose:** M1 Heuristics, M2 Emergency Pathfinder, **M3 Invariant Guardian (safety)**,
  **M4 Data & Resilience**.
- **Orchestrator code comments:** **M3 Pathfinder**, **M4 Safety Gate**, **M5 Resilience**.

These disagree on who owns safety vs resilience.

**Decision (adopted, matches the folder layout in the GitHub doc):**

| Member | Owns | Folder |
|---|---|---|
| Member 1 | Heuristics — person-centric priority score | `src/heuristics/` |
| Member 2 | Optimizer — spatial max-pressure + green time | `src/optimizer/` |
| Member 3 | Routing — Green Corridor + Conflict Index | `src/routing/` |
| Member 4 | **Safety** — deterministic interlock (single owner) | `src/safety/` |
| Member 5 | Resilience — confidence gate + historical fallback | `src/resilience/` |

The orchestrator is owned by the lead. **The Safety Supervisor must have exactly one
owner and must never be split** — it is the safety-critical core. Team: please ratify this
mapping so two people don't both think they own safety.

---

## 6. Naming: STM vs GatiShakti vs ATMS Delhi

The docs use three names. **Decision:** the **system** is **STM** (Smart Traffic Management
System); **GatiShakti / ATMS Delhi** is the product/deployment brand (used in the UI and
design system). Repo root is `stm-monorepo`. No code change needed — just consistent usage.

---

## 7. Requirements coverage check (are all layers satisfied?)

| Layer's ask | Covered by |
|---|---|
| L2 → L5: detection/density/confidence/ANPR | `stm.l2.detection.v1` ✅ |
| L3 → L4: actuation command (4 modes) | `stm.l3.actuation.v1` ✅ |
| L3 → L5: decision + justification (audit) | `stm.l3.decision.v1` ✅ |
| L4 → L5: controller state + health + ack | `stm.l4.controller.v1` ✅ |
| Security → L5: token/preemption outcomes | `stm.sec.audit.v1` ✅ |
| EMVS/Security → L3: signed corridor token | `stm.emvs.token.v1` ✅ |
| L5 → dashboards: one snapshot shape | `stm.l5.snapshot.v1` ✅ |
| L5 → L3: historical fallback plan | `stm.l5.fallback-plan.v1` + `GET /fallback-plan` ✅ |
| L4 timing sequence (G→Y5s→AR2s) | enforced in `layer4.ts` ✅ |
| L4 MQTT topics + heartbeat 10s / failover 30s | `mqtt-client.ts` + `heartbeat.ts` ✅ |
| L3 chaos tests (conflict block, smog fallback) | demonstrated by orchestrator + member modules ✅ |

All eight cross-layer contracts validate in CI (`contracts/test/validate_examples.py`).

---

## 8. Open items for the team to ratify

1. **Layer 3 member map (§5)** — confirm Member 4 = safety, Member 5 = resilience.
2. **Phase model (§3.2)** — confirm actuation is per **phase pair** (NS/EW), with emergency
   carrying a `target_approach`. (Layer 3's `targetPhaseId: "NORTH"` examples assumed a
   single bearing.)
3. **`congestion_level` ramp** — Layer 5's 5-step ramp (CLEAR→GRIDLOCK) is the canonical
   enum; Layer 2 must emit those exact labels.
4. **Real GitHub handles in `.github/CODEOWNERS`** — replace the placeholders before
   enabling branch protection, or CODEOWNERS won't enforce.
