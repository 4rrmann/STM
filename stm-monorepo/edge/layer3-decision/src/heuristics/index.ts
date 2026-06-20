// MEMBER 1 (Normal-Mode Architect / Heuristics):
// Turn raw per-class counts into a person-centric priority score per approach.
import { ApproachData, VEHICLE_WEIGHTS } from "../contracts/types";

export function priorityScore(a: ApproachData): number {
  const weighted = a.detections.reduce(
    (sum, d) => sum + d.count * (VEHICLE_WEIGHTS[d.type] ?? 1),
    0,
  );
  // Blend demand (weighted PCU) with how long people have waited + how full the lane is.
  return weighted + a.waitingTimeSeconds * 0.1 + a.spatialOccupancyPct * 0.2;
}
