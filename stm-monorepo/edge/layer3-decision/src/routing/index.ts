// MEMBER 3 (Emergency Pathfinder): Green Corridor + Conflict Index for converging EMVs.
// Conflict Index = priorityMultiplier * 100 - etaSeconds  (higher wins; ETA tie-break).
import { EmergencyToken, PRIORITY_CLASS_MULTIPLIER, ProposedPlan } from "../contracts/types";

export function conflictIndex(t: EmergencyToken): number {
  return PRIORITY_CLASS_MULTIPLIER[t.priorityClass] * 100 - t.etaSeconds;
}

/** Resolve converging EMVs by Conflict Index. Returns the winner (or null). */
export function resolveConflict(tokens: EmergencyToken[]): EmergencyToken | null {
  if (tokens.length === 0) return null;
  return [...tokens].sort((a, b) => conflictIndex(b) - conflictIndex(a))[0];
}

/** Just-in-time corridor green on the winner's approach. */
export function corridorPlan(t: EmergencyToken): ProposedPlan {
  return { approach: t.targetPhaseId, durationSeconds: 30, mode: "GREEN_CORRIDOR" };
}
