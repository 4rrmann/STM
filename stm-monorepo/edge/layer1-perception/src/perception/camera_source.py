"""Camera ingest. Wraps a CCTV/RTSP/file source and yields frames to Layer 2.

Prototype: reads from a video file or webcam. Real edge: RTSP per junction.
Every frame is tagged with a lighting/weather/occlusion hint so Layer 2 can set
its confidence honestly from the very first stage.
"""
from __future__ import annotations
import time
from dataclasses import dataclass
from typing import Iterator, Optional

try:
    import cv2  # type: ignore
except Exception:  # keep importable without opencv installed
    cv2 = None


@dataclass
class Frame:
    intersection_id: str
    ts: str
    image: object              # numpy ndarray at runtime
    vision_hint: str           # "OK" | "LOW_LIGHT" | "RAIN" | "FOG" | "OCCLUDED"


class CameraSource:
    def __init__(self, intersection_id: str, uri: str | int = 0):
        self.intersection_id = intersection_id
        self.uri = uri

    def frames(self, fps: float = 1.0) -> Iterator[Frame]:
        if cv2 is None:
            raise RuntimeError("opencv-python not installed")
        cap = cv2.VideoCapture(self.uri)
        try:
            while True:
                ok, img = cap.read()
                if not ok:
                    break
                yield Frame(
                    intersection_id=self.intersection_id,
                    ts=_now(),
                    image=img,
                    vision_hint=_estimate_vision_hint(img),
                )
                time.sleep(1.0 / fps)
        finally:
            cap.release()


def _estimate_vision_hint(_img) -> str:
    # TODO: brightness/contrast/blur heuristics -> LOW_LIGHT / FOG / OCCLUDED.
    return "OK"


def _now() -> str:
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).isoformat()
