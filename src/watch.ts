import { fetchBalance, formatDelta, formatEth } from './rpc.ts';

export type WatchOptions = {
  rpcUrl: string;
  address: string;
  intervalMs: number;
  once?: boolean;
  log?: (line: string) => void;
  read?: (address: string) => Promise<bigint>;
};

export function renderUpdate(previous: bigint | null, current: bigint): string {
  if (previous === null) return `balance ${formatEth(current)}`;
  if (previous === current) return `unchanged ${formatEth(current)}`;
  return `delta ${formatDelta(previous, current)} now ${formatEth(current)}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function watchBalance(options: WatchOptions): Promise<void> {
  const log = options.log ?? ((line: string) => console.log(line));
  const read = options.read ?? ((address: string) => fetchBalance(options.rpcUrl, address));
  let previous: bigint | null = null;
  for (;;) {
    const current = await read(options.address);
    if (previous === null || current !== previous) {
      log(renderUpdate(previous, current));
    }
    previous = current;
    if (options.once) return;
    await sleep(options.intervalMs);
  }
}
