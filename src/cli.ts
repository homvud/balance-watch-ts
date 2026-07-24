#!/usr/bin/env -S node --experimental-strip-types
import { parseArgs } from 'node:util';
import { watchBalance } from './watch.ts';

const HELP = `wwatch <address> [options]

Poll an EVM address balance over JSON-RPC and log changes.

Options:
  --rpc <url>       JSON-RPC endpoint (default http://localhost:8545)
  --interval <ms>   Poll interval in milliseconds (default 5000)
  --once            Read one balance and exit
  -h, --help        Show this help
`;

function usageError(message: string): never {
  console.error(`wwatch: ${message}`);
  console.error('try wwatch --help');
  process.exit(2);
}

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      rpc: { type: 'string', default: 'http://localhost:8545' },
      interval: { type: 'string', default: '5000' },
      once: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (parsed.values.help) {
    console.log(HELP);
    return 0;
  }
  const address = parsed.positionals[0];
  if (!address) usageError('missing address');
  if (parsed.positionals.length > 1) usageError('too many positional arguments');
  const intervalMs = Number(parsed.values.interval);
  if (!Number.isInteger(intervalMs) || intervalMs < 0) {
    usageError('interval must be a non-negative integer');
  }
  await watchBalance({
    rpcUrl: parsed.values.rpc,
    address,
    intervalMs,
    once: parsed.values.once,
  });
  return 0;
}

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
}).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`wwatch: ${message}`);
  process.exitCode = 1;
});
