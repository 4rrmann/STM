# Layers overview (one page)

Full Layer 1 design is in `LAYER1_PERCEPTION.md`. Each layer's own README lives in its
package folder. This is the at-a-glance map.

| Layer | Package | Lang | System | Owns | Produces |
|---|---|---|---|---|---|
| **L1 Perception** | `edge/layer1-perception` | Python | 1 | Camera + EMV telemetry ingest, honest vision hints | frames → L2; EMV telemetry → L3/Security |
| **L2 Processing** | `edge/layer2-processing` | Python | 1 | YOLOv8/OpenCV: detection, density, confidence, ANPR, parking | `stm.l2.detection.v1` |
| **L3 Decision** | `edge/layer3-decision` | TS | 1 | Max-pressure, Green Corridor + conflict index, **deterministic safety**, resilience | `stm.l3.actuation.v1` → L4; `stm.l3.decision.v1` → L5 |
| **L4 Control** | `edge/layer4-control` | TS | 1 | Protocol-agnostic actuation, DAL, MQTT bus, heartbeat/failover | `stm.l4.controller.v1` |
| **L5 Data + Apps** | `cloud/layer5-data`, `cloud/applications` | Py + TS/React | 2 | System of record, DAL, dashboards, public app, historical fallback | `stm.l5.snapshot.v1`, `stm.l5.fallback-plan.v1` |
| **Security** (spine) | `security` | Python | — | Issue/validate corridor tokens | `stm.emvs.token.v1`, `stm.sec.audit.v1` |
| **Connectivity/Resilience** (spine) | in L4 | TS | 1 | MQTT HA bus, pre-distribution, failover | (transport) |

### The two systems
- **System 1 (physical, edge, automatic):** L1 → L2 → L3 → L4. Senses the road and sets
  the lights with no human in the loop.
- **System 2 (digital, apps, on-demand):** L5. Where people observe and direct. The one
  place System 2 drives System 1 is the **EMVS green-corridor request**.

### The safety core
A deterministic Safety Supervisor (Layer 3, single owner) gates every proposed plan, and
Layer 4 physically enforces the green → yellow (5s) → all-red (2s) clearance sequence. No
optimization or emergency logic can override it.
