# balance-watch-ts

A small TypeScript watcher for EVM address balances. It polls a JSON-RPC endpoint with `eth_getBalance`, keeps the previous value in memory, and prints a line when the balance changes. The default endpoint is a local stub at `http://localhost:8545`.

## Behavior

- accepts one address positional and validates the `0x` plus 40 hex character shape
- polls every 5 seconds unless `--interval` changes it
- prints the first balance as `balance <eth>`
- prints later changes as `delta +<eth> now <eth>`
- skips unchanged polls after the first read
- exits non-zero on invalid addresses, bad RPC URLs, HTTP errors, or JSON-RPC errors
- `--once` performs one read and exits, useful for scripts and tests
- interval accepts 0 for tight local loops; default is 5000 ms

## Usage

```sh
npm run start -- 0x0000000000000000000000000000000000000000 --rpc http://localhost:8545 --interval 2000
```

Sample output:

```text
balance 1.25
delta +0.5 now 1.75
delta -0.25 now 1.5
```

One-shot:

```sh
npm run start -- 0x0000000000000000000000000000000000000000 --rpc http://localhost:8545 --once
```

## Caveats

- state is in memory only; restarting resets the previous balance
- the stub RPC must answer `eth_getBalance` with a hex wei quantity
- no retry or backoff yet; a failed poll stops the watcher
- formatting trims trailing zeros and does not add thousands separators

## Tests

```sh
npm test
npm run check
```
