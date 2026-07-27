import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { DepthDiff, PriceLevel } from "@trading-ui-lab/ws-resilient-socket";
import { WebSocketServer } from "ws";
import { createSyntheticBook, nextDiff, snapshotFromState, type SyntheticBookState } from "./depthBookGenerator";
import { computeTickPlan } from "./tickPlan";

export interface LoadGeneratorOptions {
  port?: number;
  rateMsgPerSec?: number;
  ticksPerSecond?: number;
}

export interface LoadGeneratorServer {
  port: number;
  rateMsgPerSec: number;
  close: () => Promise<void>;
}

function levelTuples(levels: PriceLevel[]): [string, string][] {
  return levels.map((level) => [String(level.price), String(level.size)]);
}

function toBinanceDiffMessage(diff: DepthDiff): string {
  return JSON.stringify({
    e: "depthUpdate",
    U: diff.firstUpdateId,
    u: diff.finalUpdateId,
    b: levelTuples(diff.bids),
    a: levelTuples(diff.asks),
  });
}

function toBinanceSnapshotResponse(state: SyntheticBookState) {
  const snapshot = snapshotFromState(state);
  return {
    lastUpdateId: snapshot.lastUpdateId,
    bids: levelTuples(snapshot.bids),
    asks: levelTuples(snapshot.asks),
  };
}

/**
 * Synthetic Node WS server standing in for the real Binance depth stream
 * during a benchmark run (PLAN.md §5) — emits `depthUpdate`-shaped
 * messages at a configurable, steady msg/sec rate, and serves the matching
 * REST `/api/v3/depth` snapshot shape on the same port, so
 * binanceDepthFeed.ts's existing parseBinanceDiffMessage/
 * parseBinanceSnapshot work against it completely unchanged — only the
 * origin a benchmark page points at differs (see
 * packages/shared-ui/src/benchmarkFeedOverrides.ts).
 *
 * One shared book/update-id sequence across every connected client: this
 * is a load generator, not a multi-tenant simulation, and a benchmark run
 * only ever has one page connected to it at a time.
 */
export function startLoadGeneratorServer(options: LoadGeneratorOptions = {}): Promise<LoadGeneratorServer> {
  const port = options.port ?? 18787;
  const rateMsgPerSec = options.rateMsgPerSec ?? 500;
  const { tickIntervalMs, messagesPerTick } = computeTickPlan(rateMsgPerSec, options.ticksPerSecond);

  const state = createSyntheticBook();

  const httpServer: HttpServer = createServer((req, res) => {
    if (req.url?.startsWith("/api/v3/depth")) {
      const body = JSON.stringify(toBinanceSnapshotResponse(state));
      res.writeHead(200, {
        "content-type": "application/json",
        "access-control-allow-origin": "*",
      });
      res.end(body);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  // No `path` option: accepts an upgrade at any path, so the WS URL built
  // by createBinanceDepthConfig (wsBase + "/<symbol>@depth@100ms") just
  // works without this server needing to know or care about the symbol.
  const wss = new WebSocketServer({ server: httpServer });

  const timer = setInterval(() => {
    if (wss.clients.size === 0) {
      return;
    }
    for (let i = 0; i < messagesPerTick; i++) {
      const message = toBinanceDiffMessage(nextDiff(state));
      for (const client of wss.clients) {
        if (client.readyState === client.OPEN) {
          client.send(message);
        }
      }
    }
  }, tickIntervalMs);

  return new Promise<LoadGeneratorServer>((resolve) => {
    httpServer.listen(port, () => {
      const actualPort = (httpServer.address() as AddressInfo).port;
      resolve({
        port: actualPort,
        rateMsgPerSec,
        async close() {
          clearInterval(timer);
          await new Promise<void>((res) => wss.close(() => res()));
          await new Promise<void>((res) => httpServer.close(() => res()));
        },
      });
    });
  });
}
