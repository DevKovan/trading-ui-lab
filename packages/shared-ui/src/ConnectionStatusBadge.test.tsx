// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConnectionStatusBadge } from "./ConnectionStatusBadge";
import type { ConnectionState } from "@trading-ui-lab/ws-resilient-socket";

const ALL_STATES: ConnectionState[] = ["disconnected", "connecting", "syncing", "live", "stale", "reconnecting"];

describe("ConnectionStatusBadge", () => {
  it.each(ALL_STATES)("renders a label for every connection state (%s)", (state) => {
    render(<ConnectionStatusBadge state={state} />);
    expect(screen.getByText(new RegExp(state, "i"))).toBeTruthy();
  });
});
