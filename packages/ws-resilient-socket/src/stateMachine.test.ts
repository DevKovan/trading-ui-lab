import { describe, expect, it } from "vitest";
import { connectionReducer, initialConnectionState } from "./stateMachine";

describe("connectionReducer", () => {
  it("starts disconnected", () => {
    expect(initialConnectionState).toBe("disconnected");
  });

  it("walks the full happy path to live", () => {
    let state = initialConnectionState;
    state = connectionReducer(state, { type: "CONNECT" });
    expect(state).toBe("connecting");
    state = connectionReducer(state, { type: "SOCKET_OPEN" });
    expect(state).toBe("syncing");
    state = connectionReducer(state, { type: "SNAPSHOT_LOADED" });
    expect(state).toBe("live");
  });

  it("goes stale on heartbeat timeout and recovers on heartbeat ok", () => {
    let state: ReturnType<typeof connectionReducer> = "live";
    state = connectionReducer(state, { type: "HEARTBEAT_TIMEOUT" });
    expect(state).toBe("stale");
    state = connectionReducer(state, { type: "HEARTBEAT_OK" });
    expect(state).toBe("live");
  });

  it("drops straight to reconnecting on a sequence gap while live", () => {
    const state = connectionReducer("live", { type: "SEQUENCE_GAP" });
    expect(state).toBe("reconnecting");
  });

  it("drops to reconnecting from stale if the heartbeat never recovers", () => {
    const state = connectionReducer("stale", { type: "HEARTBEAT_TIMEOUT" });
    expect(state).toBe("reconnecting");
  });

  it("ignores unknown events for the current state instead of throwing", () => {
    const state = connectionReducer("disconnected", { type: "SNAPSHOT_LOADED" });
    expect(state).toBe("disconnected");
  });

  it("returns to disconnected from any state on DISCONNECT", () => {
    for (const from of ["connecting", "syncing", "live", "stale", "reconnecting"] as const) {
      expect(connectionReducer(from, { type: "DISCONNECT" })).toBe("disconnected");
    }
  });
});
