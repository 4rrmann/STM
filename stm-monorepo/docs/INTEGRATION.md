# Integration — how the layers talk

One picture, then the rules. Every arrow is a contract in `contracts/`.

```
 L1 Perception ──frames──▶ L2 Processing ──stm.l2.detection.v1──▶ L3 Decision
   │  (camera)                  │                                     │
   │                            └──────────stm.l2.detection.v1────────┼──▶ L5 Data
   │                                                                  │
   └──EMV telemetry──▶ Security ──stm.emvs.token.v1──▶ L3 Decision ───┤
                          │                                           │
                          └──────────stm.sec.audit.v1────────────────▶│ (store only)
                                                                      │
                       L3 ──stm.l3.actuation.v1──▶ L4 Control         │
                       L3 ──stm.l3.decision.v1───────────────────────▶│
                       L4 ──stm.l4.controller.v1──────────────────────▶│
                                                                      ▼
                       L5 ──stm.l5.snapshot.v1──▶ dashboards    (Postgres + Redis)
                       L5 ──stm.l5.fallback-plan.v1──▶ L3  (when perception degraded)
```

## The rules
1. **One id, one clock.** Shared `intersection_id`; every `ts` is ISO-8601 UTC.
2. **Wire is snake_case, versioned.** Internal casing is your business; the wire matches
   the schema. Breaking change ⇒ new `vN`, never edit a `vN` in place.
3. **Nobody touches the DB directly.** Writes go through Layer 4's DAL / Layer 5's DAL.
4. **Change a payload ⇒ change `contracts/` in the same PR.** CI blocks otherwise.

## Live-integration order (matches the merge order)
1. **Safety / Hardware first** — Layer 4 + Layer 3 safety must be trustworthy before anything plugs in.
2. **Optimizer second** — Layer 3 max-pressure + corridor on top of the safety gate.
3. **Data third** — Layer 5 ingest + dashboards consume everyone's `stm.*` payloads.

Layer 5's simulator emits all the `stm.*` shapes today, so every team can integrate
against a live API **before** the other layers' hardware exists.
