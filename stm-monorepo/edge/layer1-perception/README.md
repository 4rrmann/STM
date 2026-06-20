# Layer 1 — Perception (`edge/layer1-perception`)

**Language:** Python · **Domain:** Perception & Vision · **System:** 1 (physical, edge)

The single entry point for all input. Ingests two independent streams per junction:
camera frames (to Layer 2) and **EMV telemetry — GPS + signed token** (the primary
emergency signal, forwarded to Layer 3). Nothing downstream works without this layer.

## Run
```bash
pip install -r requirements.txt
pip install -e ../../contracts/python    # shared models
python -c "from perception.camera_source import CameraSource; print('ok')"
```

## Produces
- Camera frames -> Layer 2 (`stm.l2.detection.v1` is emitted by Layer 2 from these).
- EMV telemetry -> Layer 3 / Security (feeds `stm.emvs.token.v1` validation).

See `docs/LAYER1_PERCEPTION.md` for the full design.
