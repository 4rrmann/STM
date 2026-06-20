# Layer 2 — Processing & Detection (`edge/layer2-processing`)

**Language:** Python · **Domain:** Perception & Vision · **System:** 1 (physical, edge)

Runs the YOLOv8 / OpenCV pipeline on Layer 1 frames and produces structured data:
per-approach counts, density, a **`cv_confidence_score`** (so Layer 3 knows when to
fall back), per-class counts, and ANPR plate events for Challan.

> **Scope note (important):** Layer 2 detects; it does **not** decide signal timing.
> The "recommended green time" idea from the model doc is Layer 3's responsibility.
> Layer 2 emits `stm.l2.detection.v1` only. See `docs/REPO_ANALYSIS.md`.

## Run
```bash
pip install -r requirements.txt
pip install -e ../../contracts/python
uvicorn layer2.service:app --reload --port 8002   # from src/
```

## Produces
- `stm.l2.detection.v1` -> Layer 3 (decision input) + Layer 5 (storage/dashboards).
