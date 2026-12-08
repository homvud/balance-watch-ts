import assert from 'node:assert/strict';
import test from 'node:test';

import { formatEth } from '../src/rpc.ts';

test('formatEth keeps small wei values exact', () => {
  assert.equal(formatEth(1n), '0.000000000000000001');
  assert.equal(formatEth(1000000000000000001n), '1.000000000000000001');
});

test('formatEth handles negative values', () => {
  assert.equal(formatEth(-1n), '-0.000000000000000001');
});
