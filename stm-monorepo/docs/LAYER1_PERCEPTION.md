# Layer 1 — Perception

**Smart Traffic Management System (STM) · GatiShakti / ATMS Delhi**
Domain: Perception & Vision · System: 1 (physical · edge · automatic)
Package: `edge/layer1-perception` · Language: Python

> This is the layer that has no separate ideation doc of its own — it is referenced by
> every other layer but never written down. This document fills that void: it defines
> exactly what Layer 1 ingests, what it guarantees, what it hands downstream, and the
> contracts it touches, so the perception work is fully specified and buildable.

---

## 1. What Layer 1 is

Layer 1 is the **single entry point for all input** into the system. Nothing else in
STM sees the physical world directly — Layer 2's models, Layer 3's optimizer, Layer 5's
dashboards all ultimately consume what Layer 1 collects. If Layer 1 is wrong or silent,
every layer above it is blind.

It sits at the very bottom of the five-layer model
(**Perception** → Processing → Decision → Communication → Data) and runs entirely on the
**edge**, at or near each junction. It is automatic and real-time: there is no human in
the loop.

Layer 1 does two jobs, and only two:

1. **Acquire** the raw streams — camera frames and emergency-vehicle telemetry — from the
   physical environment, reliably and with honest quality metadata.
2. **Forward** them to the right consumer in a normalized shape: frames to Layer 2,
   EMV telemetry to Layer 3 / the Security spine.

Crucially, **Layer 1 does not interpret.** It does not run YOLO (that is Layer 2), it does
not decide timings (Layer 3), it does not validate tokens (Security). Keeping perception
"dumb but reliable" is what lets every layer above it be tested independently.

---

## 2. Where it sits — the two systems

In the two-systems model, Layer 1 is the **first stage of System 1** (the physical,
automatic world):

```
  Layer 1            Layer 2          Layer 3           Layer 4         Layer 5
  PERCEPTION   →   PROCESSING   →   DECISION    →   COMMUNICATION  →   DATA
  (this doc)       YOLOv8/OpenCV    optimizer+safety   actuation        store + UX
   cameras ─┐
            ├─→ frames ───────────→ detection/density ─→ plan ─→ signal ─→ snapshot
   EMV  ────┘
   telemetry ───────────────────────────→ corridor request (token) ──────→ audit
```

The camera path is the slow, continuous sensing loop. The EMV-telemetry path is the fast,
event-driven safety-critical loop — and it is **the primary emergency signal**, not the
camera. The camera only corroborates an emergency later, downstream.

---

## 3. What Layer 1 ingests

Layer 1 normalizes a deliberately heterogeneous set of sources into two clean streams.

### 3.1 Camera & sensor sources (→ Layer 2)

| Source | What it provides | Notes |
|---|---|---|
| CCTV / junction cameras | Live video of each approach | Primary source for vehicle detection & density |
| Signal-mounted cameras | Close-up of the stop line | ANPR / plate reads for Challan |
| Parking cameras | Parking-lot frames | Feeds Layer 2's parking-occupancy model |
| GIS metadata | Junction geometry, approach bearings, lane layout | Static; tags each stream so downstream knows N/S/E/W |
| Signal-controller APIs | Current light state read-back | Lets the system know the *actual* hardware state |

### 3.2 Emergency-vehicle telemetry (→ Layer 3 / Security)

A separate, independent stream straight off the network — **not** derived from vision:

- **GPS position + speed** of the emergency vehicle.
- A **signed token** identifying the vehicle and (inside the token) its priority class.
- A device/heartbeat id so the corridor logic knows the source is live.

This stream is the trigger for the Green Corridor. Layer 1 forwards it **untouched** —
it never inspects or trusts the token itself; the Security spine validates it.

---

## 4. What Layer 1 guarantees (the honest-confidence contract)

The single most valuable thing Layer 1 contributes — beyond pixels — is an **honest
quality signal** attached to every frame. Layer 3's entire fail-safe story (drop to
historical timings when vision is unreliable) depends on confidence being trustworthy,
and confidence starts here.

Each frame is tagged with a **vision hint** computed from cheap, fast heuristics before
any model runs:

| Vision hint | Trigger | Consequence downstream |
|---|---|---|
| `OK` | Normal brightness/contrast/clarity | Layer 2 runs at full confidence |
| `LOW_LIGHT` | Night / underexposed | Layer 2 lowers `cv_confidence_score` |
| `RAIN` / `FOG` | Low contrast, scatter | Layer 2 lowers confidence; may trip the gate |
| `OCCLUDED` | Camera blocked / smeared | Layer 2 flags `degraded`; Layer 3 falls back |

This means a degraded feed is **declared at the edge**, immediately, rather than being
silently passed up as if it were clean data. Layer 2 turns the hint into the numeric
`cv_confidence_score`; Layer 3 compares that to the 0.70 threshold and switches to the
historical fallback plan when it drops. The chain only works if Layer 1 is honest.

---

## 5. What Layer 1 produces (two output streams)

### 5.1 Frames → Layer 2

A normalized frame object per source, carrying: the shared `intersection_id`, an ISO-8601
UTC timestamp, the image, the source's approach/bearing (from GIS metadata), and the
vision hint. Layer 2 consumes these and emits the canonical `stm.l2.detection.v1`
(per-approach counts, density, `cv_confidence_score`, class split, ANPR plate events).

> Layer 1 does **not** emit `stm.l2.detection.v1` itself — that is Layer 2's contract.
> Layer 1's output is the *input* to it. This keeps the boundary clean and testable.

### 5.2 EMV telemetry → Layer 3 / Security

The GPS + signed-token record, forwarded as-is. The Security spine validates the token
and issues / confirms `stm.emvs.token.v1`; Layer 3 uses that token to open a corridor.

---

## 6. Contracts touched

| Contract | Direction | Layer 1's role |
|---|---|---|
| (internal) `Frame` | L1 → L2 | **Produces.** Normalized camera frame + vision hint. |
| `stm.l2.detection.v1` | L2 → L3/L5 | **Upstream of.** Layer 1 supplies the frames Layer 2 turns into this. |
| `stm.emvs.token.v1` | EMVS/Security → L3 | **Feeds.** Layer 1 forwards the raw GPS + token that this is built from. |

The one rule Layer 1 must honor, like everyone else: a **shared `intersection_id`** space
and **ISO-8601 UTC** timestamps on every record. Get those right and integration is
mechanical.

---

## 7. Degraded-mode & resilience behavior

Layer 1's failures are physical (a camera drops, a feed goes dark, the network blips), so
its resilience rules are about *failing loudly and safely*, never about hiding a problem:

- **Feed lost** → emit a frame with `edge_status` implying offline so Layer 2 can mark
  `degraded`; Layer 3 then falls back to historical timings. The junction never depends on
  a silent dead feed.
- **Camera degraded** (rain/fog/night/occlusion) → set the vision hint; confidence drops
  honestly downstream.
- **EMV telemetry is independent of vision** → an emergency corridor can still be granted
  on GPS + token even if every camera at the junction is blind. This separation is
  deliberate and is the reason the camera is kept out of the emergency-critical path.

---

## 8. Edge deployment shape

Layer 1 runs per junction on the edge node (the same box that hosts Layer 2's inference
and Layer 4's actuator). It is designed to keep working when the cloud is unreachable:
frames and telemetry are produced locally and consumed locally by Layer 2/3/4, so an
edge node can run autonomously and reconcile with Layer 5 when connectivity returns.

---

## 9. File structure (`edge/layer1-perception`)

```
edge/layer1-perception/
├── requirements.txt
├── README.md
└── src/perception/
    ├── __init__.py
    ├── camera_source.py     # CameraSource + Frame: ingest video, tag vision hint
    └── emv_telemetry.py     # EmvTelemetry: GPS + signed token (primary emergency signal)
```

| File | Responsibility |
|---|---|
| `camera_source.py` | Wrap each camera/RTSP/file source; yield normalized `Frame`s with a vision hint. Importable without OpenCV installed (so CI and teammates without GPUs can still load it). |
| `emv_telemetry.py` | Subscribe to the EMV device stream; forward `EmvTelemetry` (GPS + token) to Layer 3 / Security untouched. |

---

## 10. Ownership & how to run

**Owner:** Perception & Vision domain (shared with Layer 2). **Branch prefix:** `vision/`.

```bash
cd edge/layer1-perception
pip install -r requirements.txt
pip install -e ../../contracts/python      # shared contracts
python -c "from perception.camera_source import CameraSource; print('Layer 1 OK')"
```

---

## 11. Definition of done (Layer 1)

- [ ] Camera sources ingest from file/RTSP and yield normalized `Frame`s tagged with a
      vision hint and the shared `intersection_id` + UTC `ts`.
- [ ] Vision-hint heuristics distinguish at least `OK` / `LOW_LIGHT` / `OCCLUDED`.
- [ ] EMV telemetry is forwarded independently of the camera path.
- [ ] A dropped feed surfaces as a degraded/offline signal (never silent).
- [ ] Module imports cleanly without OpenCV/GPU present (for CI + teammates).
