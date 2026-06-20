"""Pydantic v2 models mirroring contracts/schemas/*.schema.json."""
from __future__ import annotations
from typing import Literal, Optional
from pydantic import BaseModel, Field

Bearing = Literal["N", "S", "E", "W"]
Phase = Literal["NS", "EW"]
PriorityClass = Literal["CRITICAL", "HIGH", "NORMAL"]
ExecutionMode = Literal["NORMAL_MAX_PRESSURE", "GREEN_CORRIDOR", "SAFE_DEFAULT", "HISTORICAL_FALLBACK"]
PlanType = Literal["MAX_PRESSURE", "STARVATION", "TOD_FALLBACK", "EMERGENCY", "SAFE_DEFAULT"]
CongestionLevel = Literal["CLEAR", "SMOOTH", "MODERATE", "HEAVY", "GRIDLOCK"]
EdgeStatus = Literal["OK", "DEGRADED", "OFFLINE"]


class PlateEvent(BaseModel):
    plate: str
    approach_id: Bearing
    ts: str
    violation_type: Literal["BUS_LANE", "PUBLIC_LANE_INTRUSION", "RED_LIGHT", "OTHER"]
    evidence_url: Optional[str] = None


class DetectionApproach(BaseModel):
    approach_id: Bearing
    vehicle_count: int = Field(ge=0)
    queue_length_m: Optional[float] = None
    occupancy: float = Field(ge=0, le=1)
    congestion_level: Optional[CongestionLevel] = None
    class_counts: Optional[dict[str, int]] = None
    detection_confidence: Optional[float] = None
    waiting_time_s: Optional[float] = None
    arrival_rate_per_min: Optional[float] = None


class L2Detection(BaseModel):
    message_type: Literal["stm.l2.detection.v1"] = "stm.l2.detection.v1"
    intersection_id: str
    ts: str
    cv_confidence_score: float = Field(ge=0, le=1)
    degraded: Optional[bool] = None
    edge_status: Optional[EdgeStatus] = None
    approaches: list[DetectionApproach]
    plate_events: Optional[list[PlateEvent]] = None


class EmergencyToken(BaseModel):
    message_type: Literal["stm.emvs.token.v1"] = "stm.emvs.token.v1"
    emv_id: str
    priority_class: PriorityClass
    eta_s: int = Field(ge=0)
    token: str
    target_approach: Bearing
    route: Optional[list[str]] = None
    issued_at: str
    expires_at: str


class Clearance(BaseModel):
    yellow_s: int = 5
    all_red_s: int = 2


class ActuationCommand(BaseModel):
    message_type: Literal["stm.l3.actuation.v1"] = "stm.l3.actuation.v1"
    intersection_id: str
    command_id: str
    phase: Phase
    target_approach: Optional[Bearing] = None
    duration_s: int = Field(ge=1)
    clearance: Clearance
    execution_mode: ExecutionMode


class L3Decision(BaseModel):
    message_type: Literal["stm.l3.decision.v1"] = "stm.l3.decision.v1"
    intersection_id: str
    ts: str
    active_phase: Phase
    plan_type: PlanType
    green_duration_s: int
    green_remaining_s: Optional[int] = None
    emergency_active: Optional[bool] = None
    corridor_status: Optional[Literal["NONE", "REQUESTED", "ACTIVE", "CONFLICT", "CLEARED"]] = None
    optimization_metrics: Optional[dict] = None
    decision: Optional[dict] = None


class L4Controller(BaseModel):
    message_type: Literal["stm.l4.controller.v1"] = "stm.l4.controller.v1"
    intersection_id: str
    ts: str
    controller_type: Literal["NTCIP", "MODBUS", "GPIO", "REST", "VENDOR", "SIMULATED"]
    execution_mode: ExecutionMode
    signal_state: dict[str, Literal["GREEN", "YELLOW", "RED"]]
    command_ack: dict
    junction_health: Optional[dict] = None


class SecAudit(BaseModel):
    message_type: Literal["stm.sec.audit.v1"] = "stm.sec.audit.v1"
    ts: str
    event_type: Literal["TOKEN_VALIDATED", "TOKEN_REJECTED", "PREEMPTION_GRANTED",
                         "PREEMPTION_DENIED", "CONFLICT_RESOLVED", "MANUAL_OVERRIDE"]
    outcome: Literal["ALLOW", "DENY"]
    intersection_id: Optional[str] = None
    emv_id: Optional[str] = None
    token_id: Optional[str] = None
    reason: Optional[str] = None
    actor: Optional[str] = None


class SnapshotApproach(BaseModel):
    approach_id: Bearing
    congestion_score: float = Field(ge=0, le=1)
    vehicle_count: int = Field(ge=0)
    queue_length_m: Optional[float] = None


class L5Snapshot(BaseModel):
    message_type: Literal["stm.l5.snapshot.v1"] = "stm.l5.snapshot.v1"
    intersection_id: str
    code: Optional[str] = None
    name: Optional[str] = None
    zone: Optional[str] = None
    active_phase: Phase
    plan_type: PlanType
    green_duration_s: Optional[float] = None
    phase_elapsed_s: Optional[float] = None
    layer: Optional[Literal["L0", "L1", "L2", "L3", "L4"]] = None
    emergency_active: Optional[bool] = None
    emergency_bearing: Optional[Bearing] = None
    congestion_score: float = Field(ge=0, le=1)
    lat: Optional[float] = None
    lng: Optional[float] = None
    approaches: list[SnapshotApproach]


class FallbackPlanItem(BaseModel):
    phase: Phase
    recommended_green_s: int = Field(ge=1)
    historical_demand: Optional[float] = None


class FallbackPlan(BaseModel):
    message_type: Literal["stm.l5.fallback-plan.v1"] = "stm.l5.fallback-plan.v1"
    intersection_id: str
    generated_for_ts: Optional[str] = None
    plans: list[FallbackPlanItem]
