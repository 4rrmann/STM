// MEMBER 4 (Invariant Guardian): the DETERMINISTIC Safety Supervisor.
// It does not optimize anything. Its sole job: never let the hardware enter an
// unsafe state, regardless of what the optimizer or corridor logic requested.
import { ProposedPlan, approachToPhase } from "../contracts/types";

// Phases that may NOT be green together. NS and EW conflict by definition.
const CONFLICT_MATRIX: Record<string, string[]> = { NS: ["EW"], EW: ["NS"] };

export interface SafetyVerdict { safe: boolean; reason: string; }

export class SafetySupervisor {
  /** Validate a single proposed plan against hard interlocks. */
  validate(plan: ProposedPlan, currentlyGreenPhase?: "NS" | "EW"): SafetyVerdict {
    const requested = approachToPhase(plan.approach);
    if (plan.durationSeconds <= 0) return { safe: false, reason: "Non-positive green duration" };
    if (currentlyGreenPhase && CONFLICT_MATRIX[requested]?.includes(currentlyGreenPhase)) {
      return { safe: false, reason: `Conflicting greens: ${requested} vs active ${currentlyGreenPhase}` };
    }
    return { safe: true, reason: "Interlocks satisfied" };
  }
}

// Clearance intervals are physical safety constants, enforced by Layer 4.
export const CLEARANCE = { yellowSeconds: 5, allRedSeconds: 2 } as const;
