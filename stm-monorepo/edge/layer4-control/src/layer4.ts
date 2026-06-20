// HardwareActuator: receives stm.l3.actuation.v1, persists via DAL, runs the strict
// timing sequence through the adapter, and reports stm.l4.controller.v1.
import type { ActuationCommand, L4Controller, Bearing } from "@stm/contracts";
import { DAL } from "./dal";
import { ProtocolAdapter } from "./protocol-adapter";
import { MqttClient } from "./mqtt-client";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// In a real run these are full seconds; demo shrinks them.
const SCALE = Number(process.env.CLEARANCE_SCALE_MS ?? 1000);

export class HardwareActuator {
  constructor(
    private junctionId: string,
    private dal: DAL,
    private adapter: ProtocolAdapter,
    private mqtt: MqttClient,
  ) {}

  private approachFor(cmd: ActuationCommand): Bearing {
    return cmd.target_approach ?? (cmd.phase === "NS" ? "N" : "E");
  }

  async execute(cmd: ActuationCommand): Promise<L4Controller> {
    // 1) validate
    if (cmd.duration_s <= 0) throw new Error("Invalid duration");
    // 2) persist PENDING
    const rec = await this.dal.writePending(cmd);
    const approach: Bearing = this.approachFor(cmd);
    let ok = true;
    try {
      // 3-6) strict signal timing sequence — never skip a step
      await this.adapter.set(approach, "GREEN");
      await sleep(cmd.duration_s * SCALE);
      await this.adapter.set(approach, "YELLOW");
      await sleep(cmd.clearance.yellow_s * SCALE);
      await this.adapter.set(approach, "RED"); // all-red clearance
      await sleep(cmd.clearance.all_red_s * SCALE);
    } catch {
      ok = false;
    }
    // 7) mark EXECUTED/FAILED
    await this.dal.markExecuted(rec, ok);

    const status: L4Controller = {
      message_type: "stm.l4.controller.v1",
      intersection_id: this.junctionId,
      ts: new Date().toISOString(),
      controller_type: this.adapter.type(),
      execution_mode: cmd.execution_mode,
      signal_state: { [cmd.phase]: "GREEN", [cmd.phase === "NS" ? "EW" : "NS"]: "RED" },
      command_ack: { command_id: cmd.command_id, applied: ok, rtt_ms: 12 },
      junction_health: { edge_status: "OK", broker_connected: true, last_heartbeat_ts: new Date().toISOString() },
    };
    // 8) publish status
    this.mqtt.publishStatus(status);
    return status;
  }
}
