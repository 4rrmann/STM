# Contributing

The repo is structured so five people (plus a lead) can work in parallel without stepping
on each other. The rules below are what keep `main` safe and integration mechanical.

---

## 1. Branching

Branch off `main` with a **strict prefix** so CI and ownership stay organized:

| Prefix | Scope | Layers |
|---|---|---|
| `vision/` | YOLOv8, OpenCV, ANPR, perception | L1, L2 |
| `engine/` | max-pressure, corridor, optimizer | L3 |
| `hardware/` | safety gate, adapters, actuation | L3 safety, L4 |
| `cloud/` | DB, dashboards, APIs, frontend | L5 |
| `security/` | tokens, signing, audit | Security spine |

Example: `engine/maxpressure-starvation-guard`, `hardware/modbus-adapter`.

Nobody pushes directly to `main`. Every change is a PR with **at least one approving review
from a *separate* domain owner**.

---

## 2. Merge order (the integration funnel)

When isolated branches merge back, order matters — the safety foundation goes in first:

1. **Safety / Hardware first** (`hardware/`) — the deterministic safety gate + adapters.
   Everything else plugs into a trustworthy base.
2. **Optimizer second** (`engine/`) — max-pressure + Green Corridor on top of the gate.
3. **Data third** (`cloud/`) — Layer 5 ingest + dashboards consume everyone's payloads.

Perception (`vision/`) and security (`security/`) merge as their contracts stabilize.

---

## 3. Contract discipline (the one hard rule)

`contracts/` is the single source of truth. Two rules, no exceptions:

1. **If you change a cross-layer payload, you change `contracts/` in the *same* PR** —
   schema + example + the TS/Python binding. CI's contract gate will fail otherwise.
2. **Never edit a published `stm.*.vN` in place.** Breaking change ⇒ add `...v2` alongside,
   migrate consumers, retire `v1`. Additive optional fields within a version are fine.

Before pushing: `python contracts/test/validate_examples.py` must pass. The wire is
snake_case + ISO-8601 UTC + shared `intersection_id`; map to/from your internal casing at
the boundary (see Layer 3's `BEARING_TO_WIRE` / `approachToPhase`).

---

## 4. The safety core is sacred

The **deterministic Safety Supervisor** (Layer 3, `src/safety/`) has exactly **one owner**
and must never be split across people. It does not optimize anything — its only job is to
guarantee the hardware never enters an unsafe state, regardless of what the optimizer or
corridor logic requests. The green → yellow (5s) → all-red (2s) clearance sequence
(enforced physically in Layer 4) is never skipped. PRs that weaken these get rejected.

---

## 5. Code style

- **TypeScript:** strict mode on (see each `tsconfig.json`). `pnpm -r typecheck` must pass.
  ES modules, no default-export soup; keep each member's module behind a clear function.
- **Python:** `ruff` clean; type hints on public functions; pydantic models for any wire
  data (import from `stm_contracts`, don't hand-roll dicts).
- **Commits:** conventional-ish prefixes help (`feat:`, `fix:`, `chore:`, `docs:`).
- **2-space** indent for TS/JSON/YAML, **4-space** for Python (`.editorconfig` enforces).

---

## 6. PR checklist (also in the PR template)

- [ ] Correct branch prefix + respects the merge order.
- [ ] No cross-layer payload changed, **or** `contracts/` updated in the same PR.
- [ ] `contracts/test/validate_examples.py` passes locally.
- [ ] `pnpm -r typecheck` (TS) / `ruff check` + `pytest` (Python) pass.
- [ ] One approving review from a separate domain owner.

---

## 7. Demo freeze

Once `main` is stitched together, the repo goes into **feature freeze**: bug fixes only.
Pull `main`, run the mock generators (conflicting data, simulated smog, overlapping EMVs),
and make sure the degradation fallbacks and the safety gate behave — with the terminal
logs clearly showing the system making those decisions, for the final presentation.
