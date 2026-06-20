/**
 * @stm/contracts — canonical cross-layer wire types.
 *
 * RULE: these are WIRE shapes. Field names are snake_case and match the JSON
 * Schemas in ../schemas exactly. Internal modules may use their own casing,
 * but MUST serialize to/from these shapes at every layer boundary.
 *
 * One rule for everyone: shared `intersection_id` space + ISO-8601 UTC `ts`.
 */

export type Bearing = "N" | "S" | "E" | "W";
export type Phase = "NS" | "EW";
export type PriorityClass = "CRITICAL" | "HIGH" | "NORMAL";
export type ExecutionMode =
  | "NORMAL_MAX_PRESSURE"
  | "GREEN_CORRIDOR"
  | "SAFE_DEFAULT"
  | "HISTORICAL_FALLBACK";
export type PlanType =
  | "MAX_PRESSURE"
  | "STARVATION"
  | "TOD_FALLBACK"
  | "EMERGENCY"
  | "SAFE_DEFAULT";
export type CongestionLevel = "CLEAR" | "SMOOTH" | "MODERATE" | "HEAVY" | "GRIDLOCK";
export type EdgeStatus = "OK" | "DEGRADED" | "OFFLINE";

// ---- stm.l2.detection.v1 (Layer 2 -> L3 input + L5 storage) ----
export interface PlateEvent {
  plate: string;
  approach_id: Bearing;
  ts: string;
  violation_type: "BUS_LANE" | "PUBLIC_LANE_INTRUSION" | "RED_LIGHT" | "OTHER";
  evidence_url?: string;
}
export interface DetectionApproach {
  approach_id: Bearing;
  vehicle_count: number;
  queue_length_m?: number;
  occupancy: number; // 0..1
  congestion_level?: CongestionLevel;
  class_counts?: Record<string, number>;
  detection_confidence?: number;
  waiting_time_s?: number;
  arrival_rate_per_min?: number;
}
export interface L2Detection {
  message_type: "stm.l2.detection.v1";
  intersection_id: string;
  ts: string;
  cv_confidence_score: number; // < 0.70 => historical fallback
  degraded?: boolean;
  edge_status?: EdgeStatus;
  approaches: DetectionApproach[];
  plate_events?: PlateEvent[];
}

// ---- stm.emvs.token.v1 (EMVS / Security spine) ----
export interface EmergencyToken {
  message_type: "stm.emvs.token.v1";
  emv_id: string;
  priority_class: PriorityClass;
  eta_s: number;
  token: string;
  target_approach: Bearing;
  route?: string[];
  issued_at: string;
  expires_at: string;
}

// ---- stm.l3.actuation.v1 (L3 -> L4, internal edge contract) ----
export interface ActuationCommand {
  message_type: "stm.l3.actuation.v1";
  intersection_id: string;
  command_id: string;
  phase: Phase;
  target_approach?: Bearing;
  duration_s: number;
  clearance: { yellow_s: number; all_red_s: number };
  execution_mode: ExecutionMode;
}

// ---- stm.l3.decision.v1 (L3 -> L5 audit/dashboards) ----
export interface L3Decision {
  message_type: "stm.l3.decision.v1";
  intersection_id: string;
  ts: string;
  active_phase: Phase;
  plan_type: PlanType;
  green_duration_s: number;
  green_remaining_s?: number;
  emergency_active?: boolean;
  corridor_status?: "NONE" | "REQUESTED" | "ACTIVE" | "CONFLICT" | "CLEARED";
  optimization_metrics?: { pressure?: number; served_pcu?: number; starvation_guard?: boolean };
  decision?: { chosen_phase?: string; reason?: string; inputs?: Record<string, unknown> };
}

// ---- stm.l4.controller.v1 (L4 -> L5) ----
export interface L4Controller {
  message_type: "stm.l4.controller.v1";
  intersection_id: string;
  ts: string;
  controller_type: "NTCIP" | "MODBUS" | "GPIO" | "REST" | "VENDOR" | "SIMULATED";
  execution_mode: ExecutionMode;
  signal_state: Record<string, "GREEN" | "YELLOW" | "RED">;
  command_ack: { command_id: string; applied: boolean; rtt_ms?: number };
  junction_health?: { edge_status?: EdgeStatus; broker_connected?: boolean; last_heartbeat_ts?: string };
}

// ---- stm.sec.audit.v1 (Security spine -> L5 store only) ----
export interface SecAudit {
  message_type: "stm.sec.audit.v1";
  ts: string;
  event_type:
    | "TOKEN_VALIDATED" | "TOKEN_REJECTED" | "PREEMPTION_GRANTED"
    | "PREEMPTION_DENIED" | "CONFLICT_RESOLVED" | "MANUAL_OVERRIDE";
  outcome: "ALLOW" | "DENY";
  intersection_id?: string;
  emv_id?: string;
  token_id?: string;
  reason?: string;
  actor?: string;
}

// ---- stm.l5.snapshot.v1 (L5 -> all dashboards) ----
export interface SnapshotApproach {
  approach_id: Bearing;
  congestion_score: number;
  vehicle_count: number;
  queue_length_m?: number;
}
export interface L5Snapshot {
  message_type: "stm.l5.snapshot.v1";
  intersection_id: string;
  code?: string;
  name?: string;
  zone?: string;
  active_phase: Phase;
  plan_type: PlanType;
  green_duration_s?: number;
  phase_elapsed_s?: number;
  layer?: "L0" | "L1" | "L2" | "L3" | "L4";
  emergency_active?: boolean;
  emergency_bearing?: Bearing;
  congestion_score: number;
  lat?: number;
  lng?: number;
  approaches: SnapshotApproach[];
}

// ---- stm.l5.fallback-plan.v1 (L5 -> L3) ----
export interface FallbackPlan {
  message_type: "stm.l5.fallback-plan.v1";
  intersection_id: string;
  generated_for_ts?: string;
  plans: { phase: Phase; recommended_green_s: number; historical_demand?: number }[];
}
