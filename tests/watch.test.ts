import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';

import { fetchBalance, formatDelta, formatEth, parseHexQuantity } from '../src/rpc.ts';
import { renderUpdate, watchBalance } from '../src/watch.ts';

const ADDRESS = '0x' + 'ab'.repeat(20);

test('parseHexQuantity accepts hex wei', () => {
  assert.equal(parseHexQuantity('0x0'), 0n);
  assert.equal(parseHexQuantity('0xde0b6b3a7640000'), 10n ** 18n);
});

test('parseHexQuantity rejects malformed values', () => {
  assert.throws(() => parseHexQuantity('12'), /invalid hex quantity/);
  assert.throws(() => parseHexQuantity(null), /invalid hex quantity/);
});

test('formatEth trims trailing zeros', () => {
  assert.equal(formatEth(0n), '0');
  assert.equal(formatEth(10n ** 18n), '1');
  assert.equal(formatEth(15n * 10n ** 17n), '1.5');
  assert.equal(formatEth(-25n * 10n ** 17n), '-2.5');
});

test('formatDelta keeps the sign', () => {
  assert.equal(formatDelta(10n ** 18n, 3n * 10n ** 18n), '+2');
  assert.equal(formatDelta(3n * 10n ** 18n, 10n ** 18n), '-2');
  assert.equal(formatDelta(5n, 5n), '0');
});

test('renderUpdate describes first and later reads', () => {
  assert.equal(renderUpdate(null, 2n * 10n ** 18n), 'balance 2');
  assert.equal(renderUpdate(2n * 10n ** 18n, 3n * 10n ** 18n), 'delta +1 now 3');
  assert.equal(renderUpdate(3n, 3n), 'unchanged 0.000000000000000003');
});

test('watchBalance logs one read and stops', async () => {
  const lines: string[] = [];
  await watchBalance({
    rpcUrl: 'http://127.0.0.1:1',
    address: ADDRESS,
    intervalMs: 0,
    once: true,
    log: (line: string) => lines.push(line),
    read: async () => 2n * 10n ** 18n,
  });
  assert.deepEqual(lines, ['balance 2']);
});

test('fetchBalance posts eth_getBalance to the rpc url', async () => {
  let requestBody = '';
  const server = createServer((request, response) => {
    request.on('data', (chunk: Buffer) => {
      requestBody += chunk.toString('utf8');
    });
    request.on('end', () => {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: '0xde0b6b3a7640000' }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  try {
    const balance = await fetchBalance(`http://127.0.0.1:${address.port}`, ADDRESS);
    assert.equal(balance, 10n ** 18n);
    assert.match(requestBody, /eth_getBalance/);
    assert.match(requestBody, new RegExp(ADDRESS));
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('fetchBalance rejects a bad address', async () => {
  await assert.rejects(() => fetchBalance('http://127.0.0.1:1', '0x123'), /invalid address/);
});
