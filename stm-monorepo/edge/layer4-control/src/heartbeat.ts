// Heartbeat + failover. Publish every 10s; if no broker ping for >30s, go local.
export class HeartbeatManager {
  private lastBrokerPing = Date.now();
  isLocalMode = false;

  start(junctionId: string, publish: (topic: string, payload: string) => void) {
    setInterval(() => {
      publish(`stm/heartbeat/${junctionId}`, JSON.stringify({ status: "alive", ts: new Date().toISOString() }));
    }, 10_000);

    setInterval(() => {
      const silent = Date.now() - this.lastBrokerPing;
      if (silent > 30_000 && !this.isLocalMode) {
        this.isLocalMode = true;
        console.log(`[Heartbeat] No broker for ${Math.round(silent / 1000)}s -> LOCAL AUTONOMOUS mode`);
      }
    }, 5_000);
  }

  brokerPing() { this.lastBrokerPing = Date.now(); if (this.isLocalMode) this.isLocalMode = false; }
}
