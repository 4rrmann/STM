// Data Access Layer: nothing in the system writes to the DB except through here.
// Prototype = in-memory + console. Real = POST to Layer 5 ingest / direct DB.
import type { ActuationCommand, ExecutionMode } from "@stm/contracts";

export interface ExecutionRecord {
  command: ActuationCommand;
  executed_at: string;
  execution_mode: ExecutionMode;
  status: "PENDING" | "EXECUTED" | "FAILED";
  clearance: { yellow_s: number; all_red_s: number };
}

export class DAL {
  private log: ExecutionRecord[] = [];

  async writePending(command: ActuationCommand): Promise<ExecutionRecord> {
    const rec: ExecutionRecord = {
      command,
      executed_at: new Date().toISOString(),
      execution_mode: command.execution_mode,
      status: "PENDING",
      clearance: { yellow_s: command.clearance.yellow_s, all_red_s: command.clearance.all_red_s },
    };
    this.log.push(rec);
    return rec;
  }

  async markExecuted(rec: ExecutionRecord, ok: boolean): Promise<void> {
    rec.status = ok ? "EXECUTED" : "FAILED";
    // TODO: persist to Layer 5 (Postgres/Timescale) so dashboards + audit can read it.
  }

  history(): ExecutionRecord[] { return this.log; }
}
