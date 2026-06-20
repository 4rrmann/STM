// MEMBER 2 (Optimizer): spatial Max-Pressure. Choose the phase (NS vs EW) with the
// greater summed pressure and set a dynamic green time. // TODO: real max-pressure.
import { ApproachData, Layer2Payload, ProposedPlan } from "../contracts/types";
import { priorityScore } from "../heuristics";

export function maxPressure(payload: Layer2Payload): ProposedPlan {
  const score = (b: string) =>
    payload.approaches.filter((a) => a.approachId === b).reduce((s, a) => s + priorityScore(a), 0);
  const ns = score("NORTH") + score("SOUTH");
  const ew = score("EAST") + score("WEST");
  const winnerGroup = ns >= ew ? (["NORTH", "SOUTH"] as const) : (["EAST", "WEST"] as const);
  // Approach within the winning phase with the higher individual pressure leads.
  const lead = payload.approaches
    .filter((a) => (winnerGroup as readonly string[]).includes(a.approachId))
    .sort((x, y) => priorityScore(y) - priorityScore(x))[0];
  const leadScore = lead ? priorityScore(lead) : 0;
  const durationSeconds = Math.max(15, Math.min(90, Math.round(15 + leadScore * 1.5)));
  return { approach: (lead?.approachId ?? "NORTH") as ProposedPlan["approach"], durationSeconds, mode: "NORMAL_MAX_PRESSURE" };
}
