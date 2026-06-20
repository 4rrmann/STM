# `contracts/` — the single source of truth

Every message that crosses a layer boundary is defined **here, once**. No layer
invents its own field names. If your payload changes, you change the schema here
**in the same PR** — CI blocks the merge otherwise (see `.github/workflows/ci.yml`).

## The one rule for everyone

1. **Shared `intersection_id` space.** Every junction has one id used by all layers
   (e.g. `DEL_DL_ITO_01`). Never `junctionId` in one place and `intersection_id` in another on the wire.
2. **ISO-8601 UTC timestamps** in every `ts` field (e.g. `2026-06-20T11:00:00Z`).
3. **snake_case on the wire.** Internal code may use any casing, but the moment a
   message is published to MQTT / REST / the bus, it matches these schemas exactly.
4. **Canonical enums.** Bearings are `N | S | E | W` (never `NORTH`). Phases are `NS | EW`.

Get those right and integration is mechanical.

## What's in here

```
schemas/      JSON Schema (draft 2020-12) — the authority for every message
examples/     one valid example payload per schema (used by tests + onboarding)
typescript/   @stm/contracts — TS wire types (import from L3, L4, frontend)
python/        stm-contracts — pydantic v2 models (import from L1, L2, L5 backend, security)
test/         validate_examples.{py,mjs} — CI gate that every example matches its schema
```

## The message catalogue

| Message | Producer | Consumers | Carries |
|---|---|---|---|
| `stm.l2.detection.v1` | Layer 2 | Layer 3, Layer 5 | per-approach counts, density, `cv_confidence_score`, class split, ANPR plate events |
| `stm.emvs.token.v1` | EMVS + Security | Layer 3 | signed, time-bound, route-scoped, revocable corridor token (priority **inside** the token) |
| `stm.l3.actuation.v1` | Layer 3 | Layer 4 | the validated plan to actuate (phase, duration, clearance, execution mode) |
| `stm.l3.decision.v1` | Layer 3 | Layer 5 | the decision + the inputs that justified it (audit) |
| `stm.l4.controller.v1` | Layer 4 | Layer 5 | actual signal state, command ack/RTT, junction health |
| `stm.sec.audit.v1` | Security spine | Layer 5 (store only) | token validation / preemption / conflict outcomes |
| `stm.l5.snapshot.v1` | Layer 5 | all dashboards | the one snapshot shape every screen renders |
| `stm.l5.fallback-plan.v1` | Layer 5 | Layer 3 | historical time-of-day plan used when perception is degraded |

## Versioning

- The version is in the name: `...v1`. **Never** make a breaking change to a `vN` in place.
- Breaking change ⇒ add `...v2` alongside `...v1`, migrate consumers, then retire `v1`.
- Additive optional fields are fine within the same version.

## Using the bindings

**TypeScript** (Layer 3, Layer 4, frontend):
```ts
import type { L2Detection, ActuationCommand } from "@stm/contracts";
```

**Python** (Layer 1, Layer 2, Layer 5 backend, Security):
```python
from stm_contracts import L2Detection, L5Snapshot
payload = L2Detection(intersection_id="DEL_DL_ITO_01", ts="2026-06-20T11:00:00Z",
                      cv_confidence_score=0.85, approaches=[...])
wire = payload.model_dump(mode="json")
```

## Validate locally before you push

```bash
# Python (no Node needed)
pip install jsonschema && python contracts/test/validate_examples.py
# Node
cd contracts && npm i -D ajv ajv-formats && npm run validate
```
