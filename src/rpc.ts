const HEX_QUANTITY = /^0x[0-9a-fA-F]+$/;

export type RpcResponse = {
  jsonrpc?: string;
  id?: number | string;
  result?: unknown;
  error?: { code?: number; message?: string };
};

export function parseHexQuantity(value: unknown): bigint {
  if (typeof value !== 'string' || !HEX_QUANTITY.test(value)) {
    throw new Error(`invalid hex quantity: ${String(value)}`);
  }
  return BigInt(value);
}

export function formatEth(wei: bigint): string {
  const negative = wei < 0n;
  const absolute = negative ? -wei : wei;
  const whole = absolute / 10n ** 18n;
  const fraction = (absolute % 10n ** 18n).toString().padStart(18, '0').replace(/0+$/, '');
  const body = fraction ? `${whole}.${fraction}` : `${whole}`;
  return negative ? `-${body}` : body;
}

export function formatDelta(previous: bigint, current: bigint): string {
  const delta = current - previous;
  if (delta === 0n) return '0';
  const sign = delta > 0n ? '+' : '-';
  return `${sign}${formatEth(delta < 0n ? -delta : delta)}`;
}

export async function fetchBalance(rpcUrl: string, address: string): Promise<bigint> {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    throw new Error(`invalid address: ${address}`);
  }
  let url: URL;
  try {
    url = new URL(rpcUrl);
  } catch {
    throw new Error(`invalid rpc url: ${rpcUrl}`);
  }
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_getBalance',
      params: [address, 'latest'],
    }),
  });
  if (!response.ok) throw new Error(`rpc http ${response.status}`);
  const payload = (await response.json()) as RpcResponse;
  if (payload.error) {
    throw new Error(`rpc error ${payload.error.code ?? 'unknown'}: ${payload.error.message ?? 'unknown'}`);
  }
  return parseHexQuantity(payload.result);
}
