// MEMBER 5 (Data & Resilience): Confidence Gate + historical Data-Blend fallback,
// and the SAFE_DEFAULT fixed plan when nothing can be trusted.
import { HistoricalTimingPlan, Layer2Payload, ProposedPlan } from "../contracts/types";

export const CONFIDENCE_THRESHOLD = 0.7;

/** If CV confidence is degraded, hijack the decision with the historical plan. */
export function confidenceGate(
  payload: Layer2Payload,
  historical: HistoricalTimingPlan[],
): ProposedPlan | null {
  if (payload.cvConfidenceScore >= CONFIDENCE_THRESHOLD) return null;
  const best = [...historical].sort((a, b) => b.historicalDemand - a.historicalDemand)[0];
  return { approach: best.phaseId, durationSeconds: best.recommendedGreenTime, mode: "HISTORICAL_FALLBACK" };
}

/** Last line of defence: fixed rotation, never freezes. */
export function safeDefault(): ProposedPlan {
  return { approach: "NORTH", durationSeconds: 30, mode: "SAFE_DEFAULT" };
}
