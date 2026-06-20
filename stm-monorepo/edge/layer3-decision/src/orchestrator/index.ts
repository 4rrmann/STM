/**
 * Layer 3 orchestrator — stitches Members 1-5 into one cycle.
 * Order every cycle:  Sense -> Resilience(confidence gate) -> Optimize/Corridor
 *                     -> Safety gate -> Actuate (console) -> (publish to L4 + L5)
 *
 * Demo:  CYCLE_MS=3000 pnpm --filter layer3-decision dev
 * Prod cadence is 30s (CYCLE_MS default 30000), per stm.l3.actuation.v1.
 */
import { MockDataGenerator } from "../mocks/mock-generator";
import { maxPressure } from "../optimizer";
import { resolveConflict, corridorPlan } from "../routing";
import { SafetySupervisor, CLEARANCE } from "../safety";
import { confidenceGate, safeDefault } from "../resilience";
import { approachToPhase, BEARING_TO_WIRE, ProposedPlan } from "../contracts/types";

const CYCLE_MS = Number(process.env.CYCLE_MS ?? 30000);
const sim = new MockDataGenerator();
const safety = new SafetySupervisor();
let currentGreenPhase: "NS" | "EW" | undefined;

console.log("Layer 3 Decision Engine — starting");
console.log(`Cycle = ${CYCLE_MS} ms  (set CYCLE_MS=3000 for a fast demo)\n`);

function cycle() {
  const layer2 = sim.getLayer2Data();
  const emergency = sim.triggerEmergency();
  const historical = sim.getHistoricalData();
  console.log(`--- ${new Date().toLocaleTimeString()} | CV confidence ${(layer2.cvConfidenceScore * 100).toFixed(0)}% ---`);

  // 1) Resilience first — degraded vision overrides everything except emergencies.
  let plan: ProposedPlan;
  const fallback = confidenceGate(layer2, historical);
  if (fallback && !emergency) {
    console.log("[Resilience] Degraded vision — falling back to historical timings.");
    plan = fallback;
  } else if (emergency) {
    // 2) Emergency path (Member 3). resolveConflict handles converging EMVs.
    const winner = resolveConflict([emergency]);
    plan = corridorPlan(winner!);
    console.log(`[Emergency] Valid token ${winner!.emvId} (ETA ${winner!.etaSeconds}s) -> GREEN_CORRIDOR ${winner!.targetPhaseId}`);
  } else {
    // 3) Normal optimization (Members 1 + 2).
    plan = maxPressure(layer2);
    console.log(`[Optimize] Max-pressure -> ${plan.approach} for ${plan.durationSeconds}s`);
  }

  // 4) Safety gate (Member 4) — deterministic, has the final say.
  const verdict = safety.validate(plan, currentGreenPhase);
  if (!verdict.safe) {
    console.log(`[Guard] BLOCKED (${verdict.reason}). Forcing SAFE_DEFAULT.`);
    plan = safeDefault();
  } else {
    console.log(`[Guard] OK — ${verdict.reason}.`);
  }

  // 5) Actuate (prototype = console). In integration, publish:
  //    stm.l3.actuation.v1 -> Layer 4, and stm.l3.decision.v1 -> Layer 5.
  const phase = approachToPhase(plan.approach);
  currentGreenPhase = phase;
  console.log(
    `[Actuate] ${plan.mode}: phase ${phase} (approach ${BEARING_TO_WIRE[plan.approach]}) ` +
    `for ${plan.durationSeconds}s | clearance Y${CLEARANCE.yellowSeconds}s / AR${CLEARANCE.allRedSeconds}s\n`,
  );
}

cycle();
setInterval(cycle, CYCLE_MS);
