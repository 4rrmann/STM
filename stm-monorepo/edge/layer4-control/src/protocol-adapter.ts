// Protocol-agnostic adapter: same core logic, different hardware "language".
// Prototype = console logs. Real deployment adds REST/MODBUS/NTCIP/GPIO handlers.
import type { Bearing } from "@stm/contracts";

export type ControllerType = "REST" | "MODBUS" | "GPIO" | "NTCIP" | "VENDOR" | "SIMULATED";
type Light = "GREEN" | "YELLOW" | "RED";

export class ProtocolAdapter {
  constructor(private controllerType: ControllerType = "SIMULATED", private controllerIP = "127.0.0.1") {}

  async set(approach: Bearing, state: Light): Promise<void> {
    // Build this first for the prototype: REST is the easiest path.
    switch (this.controllerType) {
      case "REST":
        // await fetch(`http://${this.controllerIP}/api/signal`, {...})
        console.log(`   [REST] ${this.controllerIP} <- ${approach} ${state}`);
        break;
      case "MODBUS":
        console.log(`   [MODBUS] ${this.controllerIP}:502 <- register(${approach}_${state}) = ON`);
        break;
      case "GPIO":
        console.log(`   [GPIO] pin(${approach}_${state}) = 1`);
        break;
      default:
        console.log(`   [SIM] ${approach} -> ${state}`);
    }
  }

  type(): ControllerType { return this.controllerType; }
}
