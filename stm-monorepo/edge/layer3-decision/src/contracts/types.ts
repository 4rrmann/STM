/**
 * Layer 3 INTERNAL types. These mirror the team's ideation doc and use the
 * internal NORTH/SOUTH/EAST/WEST + camelCase vocabulary.
 *
 * IMPORTANT: at the boundary, Layer 3 serializes to the canonical wire shapes in
 * `@stm/contracts` (stm.l3.actuation.v1 -> Layer 4, stm.l3.decision.v1 -> Layer 5).
 * Use the mappers at the bottom of this file when crossing the boundary.
 */
import type { Phase, Bearing, ExecutionMode } from "@stm/contracts";

// 1. Vehicle weights (person-centric / PCU)
export const VEHICLE_WEIGHTS = {
  Motorcycle: 0.5,
  Car: 1.0,
  AutoRickshaw: 1.2,
  MiniTruck: 2.0,
  Bus: 3.0,
  HeavyTruck: 4.0,
  Ambulance: 10.0,
} as const;
export type VehicleType = keyof typeof VEHICLE_WEIGHTS;

export const PRIORITY_CLASS_MULTIPLIER = { CRITICAL: 3, HIGH: 2, NORMAL: 1 } as const;
export type PriorityClass = keyof typeof PRIORITY_CLASS_MULTIPLIER;

export type InternalBearing = "NORTH" | "SOUTH" | "EAST" | "WEST";

export interface VehicleDetection { type: VehicleType; count: number; }
export interface ApproachData {
  approachId: InternalBearing;
  spatialOccupancyPct: number; // 0..100
  detections: VehicleDetection[];
  waitingTimeSeconds: number;
  arrivalRatePerMin: number;
}
export interface Layer2Payload {
  junctionId: string;
  timestamp: string;
  cvConfidenceScore: number; // 0..1
  approaches: ApproachData[];
}
export interface EmergencyToken {
  emvId: string;
  priorityClass: PriorityClass;
  etaSeconds: number;
  cryptographicToken: string;
  targetPhaseId: InternalBearing;
}
export interface HistoricalTimingPlan {
  phaseId: InternalBearing;
  recommendedGreenTime: number;
  historicalDemand: number;
}

/** The plan Members 1-3 propose and Member 4 (safety) gates. */
export interface ProposedPlan {
  approach: InternalBearing;
  durationSeconds: number;
  mode: ExecutionMode;
}

// ---- boundary mappers (internal -> wire) ----
export const BEARING_TO_WIRE: Record<InternalBearing, Bearing> = {
  NORTH: "N", SOUTH: "S", EAST: "E", WEST: "W",
};
export function approachToPhase(b: InternalBearing): Phase {
  return b === "NORTH" || b === "SOUTH" ? "NS" : "EW";
}
