// Mock surrounding environment (Layer 2 cameras, EMVS dispatch, Layer 5 history).
// Member 5 (Resilience) can force cvConfidenceScore < 0.70 to test the fallback,
// and flip the emergency probability to test the corridor path.
import {
  Layer2Payload, EmergencyToken, ApproachData, HistoricalTimingPlan,
  VEHICLE_WEIGHTS, InternalBearing,
} from "../contracts/types";

export class MockDataGenerator {
  // Set to a value < 0.70 to trigger the Confidence Gate (smog/rain/night).
  public forcedConfidence: number | null = null;
  // Probability that a cycle injects an emergency vehicle.
  public emergencyProbability = 0.2;

  private randomDetections() {
    return (Object.keys(VEHICLE_WEIGHTS) as (keyof typeof VEHICLE_WEIGHTS)[]).map((type) => ({
      type,
      count: Math.floor(Math.random() * 15),
    }));
  }

  private approach(approachId: InternalBearing): ApproachData {
    return {
      approachId,
      spatialOccupancyPct: Math.floor(Math.random() * 90) + 10,
      detections: this.randomDetections(),
      waitingTimeSeconds: Math.floor(Math.random() * 120),
      arrivalRatePerMin: Math.floor(Math.random() * 30),
    };
  }

  public triggerEmergency(): EmergencyToken | null {
    if (Math.random() > this.emergencyProbability) return null;
    return {
      emvId: `AMB-${Math.floor(Math.random() * 9999)}`,
      priorityClass: "CRITICAL",
      etaSeconds: Math.floor(Math.random() * 60) + 10,
      cryptographicToken: "0xVALID_MOCK_TOKEN",
      targetPhaseId: "NORTH",
    };
  }

  public getLayer2Data(): Layer2Payload {
    return {
      junctionId: "DEL_DL_ITO_01",
      timestamp: new Date().toISOString(),
      cvConfidenceScore: this.forcedConfidence ?? 0.85,
      approaches: (["NORTH", "SOUTH", "EAST", "WEST"] as InternalBearing[]).map((b) => this.approach(b)),
    };
  }

  public getHistoricalData(): HistoricalTimingPlan[] {
    return [
      { phaseId: "NORTH", recommendedGreenTime: 45, historicalDemand: 60 },
      { phaseId: "SOUTH", recommendedGreenTime: 30, historicalDemand: 40 },
      { phaseId: "EAST", recommendedGreenTime: 35, historicalDemand: 50 },
      { phaseId: "WEST", recommendedGreenTime: 30, historicalDemand: 45 },
    ];
  }
}
