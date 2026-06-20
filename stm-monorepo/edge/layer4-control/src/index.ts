// Layer 4 demo: feed it a mock stm.l3.actuation.v1 and watch the timing sequence.
// Run:  CLEARANCE_SCALE_MS=200 pnpm --filter layer4-control dev
import type { ActuationCommand } from "@stm/contracts";
import { DAL } from "./dal";
import { ProtocolAdapter } from "./protocol-adapter";
import { MqttClient } from "./mqtt-client";
import { HeartbeatManager } from "./heartbeat";
import { HardwareActuator } from "./layer4";

const JUNCTION = "DEL_DL_ITO_01";
const dal = new DAL();
const adapter = new ProtocolAdapter("SIMULATED");
const mqtt = new MqttClient(JUNCTION);
const heartbeat = new HeartbeatManager();
const actuator = new HardwareActuator(JUNCTION, dal, adapter, mqtt);

heartbeat.start(JUNCTION, (t, p) => console.log(`   [MQTT] ${t} <- ${p}`));

const mockCommand: ActuationCommand = {
  message_type: "stm.l3.actuation.v1",
  intersection_id: JUNCTION,
  command_id: "cmd_demo_1",
  phase: "NS",
  target_approach: "N",
  duration_s: 5,
  clearance: { yellow_s: 5, all_red_s: 2 },
  execution_mode: "NORMAL_MAX_PRESSURE",
};

console.log("Layer 4 Control — executing one mock command\n");
actuator.execute(mockCommand).then((status) => {
  console.log("\nFinal status:", JSON.stringify(status, null, 2));
  process.exit(0);
});
