# swiss-wasm

wasm-bindgen bindings over `swiss-core` — the pairing/schedule engine compiled
to `wasm32-unknown-unknown` for the desktop app (`packages/desktop` consumes
it as the `@swiss-manager/wasm` pnpm package).

## Exports

All functions take/return JSON strings:

| Export              | Purpose                                                      |
| ------------------- | ------------------------------------------------------------ |
| `pair_round_json`   | Pair the next Swiss round (`players_json`, `round`)          |
| `round_robin_json`  | Circle-method schedule                                       |
| `standings_json`    | Points + Buchholz/S-B/avg/progress, ranked                   |
| `schedule_json`     | Full planned schedule for any format, with `Slot` provenance |
| `resolve_slot_json` | Resolve one slot to a player index once feeders complete     |

`initSync` is exported for synchronous init; `init()` (default) fetches the
`.wasm` — in tests, `packages/desktop/jest.setup.ts` polyfills `fetch` for
`file://` URLs.

## Build

```bash
make -C crates/swiss-wasm build-wasm   # or: pnpm --filter @swiss-manager/wasm run build:wasm
```

Output goes to `pkg/` which is **committed** — desktop builds and CI need no
wasm toolchain. Rebuild and commit `pkg/` whenever `swiss-core` or this crate
changes.

## Notes

- `swiss-core`'s `rusqlite` dep is `cfg(not(wasm32))`-gated, so only the pure
  engine (types/pairing/schedule/tiebreak) is reachable here — no `Store`.
- Slot JSON shape: `{kind:"player"|"winner"|"loser"|"group_top", ...}`;
  indices are 0-based positions in the `players` array.

## Validation

```bash
cargo build -p swiss-wasm --target wasm32-unknown-unknown
cargo clippy --workspace --all-targets -- -D warnings
cd packages/desktop && pnpm jest   # exercises the real wasm via jest.setup.ts
```
