import { startLoadGeneratorServer } from "./server";

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token?.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = "true";
      }
    }
  }
  return args;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const rateMsgPerSec = args.rate ? Number(args.rate) : 500;
  const port = args.port ? Number(args.port) : 18787;

  const server = await startLoadGeneratorServer({ rateMsgPerSec, port });
  // eslint-disable-next-line no-console -- this is the CLI's own status output, not app logging.
  console.log(
    `Synthetic depth feed: ${server.rateMsgPerSec} msg/sec on ws://localhost:${server.port}, ` +
      `REST snapshot at http://localhost:${server.port}/api/v3/depth`,
  );

  const shutdown = () => {
    void server.close().then(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

void main();
