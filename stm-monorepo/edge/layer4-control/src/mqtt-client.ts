// MQTT topics (HA / clustered broker). Prototype stubs the publish/subscribe.
//   stm/junction/{id}/command  -> Layer 3 sends commands here
//   stm/corridor/active        -> corridor broadcast to ALL junctions
//   stm/junction/{id}/status   -> Layer 4 publishes its own status (stm.l4.controller.v1)
//   stm/heartbeat/{id}         -> Layer 4 heartbeat every 10s
import type { L4Controller } from "@stm/contracts";

export class MqttClient {
  constructor(private junctionId: string) {}

  publishStatus(status: L4Controller): void {
    // client.publish(`stm/junction/${this.junctionId}/status`, JSON.stringify(status))
    console.log(`   [MQTT] stm/junction/${this.junctionId}/status <- ${status.execution_mode}`);
  }

  onCommand(_handler: (raw: string) => void): void {
    // client.subscribe(`stm/junction/${this.junctionId}/command`); client.on('message', ...)
  }
}
