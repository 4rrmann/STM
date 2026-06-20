"""EMV telemetry ingest: GPS position + signed token, straight off the network.

This is the PRIMARY emergency signal (not the camera). Layer 1 forwards it to
Layer 3 untouched; the camera only corroborates downstream.
"""
from __future__ import annotations
from dataclasses import dataclass


@dataclass
class EmvTelemetry:
    emv_id: str
    lat: float
    lng: float
    speed_kmh: float
    token: str        # opaque signed token (validated by the Security spine)
    ts: str


def subscribe(_on_telemetry) -> None:
    """Subscribe to the EMV device stream (MQTT/UDP). Prototype: stubbed."""
    # client.subscribe("stm/emv/+/telemetry"); client.on_message -> _on_telemetry(EmvTelemetry(...))
    raise NotImplementedError("Wire to the EMV device stream during integration")
