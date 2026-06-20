"""Core detection pipeline -> emits stm.l2.detection.v1.

This is the contract Layer 3 and Layer 5 consume. NOTE (see docs/REPO_ANALYSIS):
Layer 2 outputs DETECTION + DENSITY + CONFIDENCE only. The green-time *decision*
belongs to Layer 3 — Layer 2 must not emit recommended_green_time on the wire.
"""
from __future__ import annotations
from datetime import datetime, timezone
from stm_contracts import L2Detection, DetectionApproach


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def build_detection(intersection_id: str, approaches: list[DetectionApproach],
                    cv_confidence: float) -> L2Detection:
    return L2Detection(
        intersection_id=intersection_id,
        ts=_now(),
        cv_confidence_score=cv_confidence,
        degraded=cv_confidence < 0.70,
        edge_status="DEGRADED" if cv_confidence < 0.70 else "OK",
        approaches=approaches,
    )


def run_yolo(_frame) -> list[DetectionApproach]:
    """Preprocess -> YOLOv8 detect/classify -> per-approach counts + density.

    TODO: real model. Returns DetectionApproach[] keyed by bearing N/S/E/W.
    """
    raise NotImplementedError("Wire YOLOv8 here; return DetectionApproach per bearing")
