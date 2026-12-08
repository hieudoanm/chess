# AGENTS.md — packages/desktop

Tournament management app — create, manage, and track competitions across
multiple formats. Tauri 2 shell + Next.js 16 static export; persistence is
SQLite via `tauri-plugin-sql` (`src/lib/db.ts`, IndexedDB fallback in browser
dev); `src-tauri/` is the Rust shell.

## Structure

- `docs/` — reference docs (own AGENTS.md does not apply; see below)
- `src/` — Next.js app: `@/*` → `src/*`, atomic design (atoms → molecules →
  organisms → templates)
- `src-tauri/` — Rust shell, built separately from the Cargo workspace

Reference docs in `docs/`:

| Doc                    | Covers                                                         |
| ---------------------- | -------------------------------------------------------------- |
| `docs/ARCHITECTURE.md` | Tech stack, directory structure, routing, state management     |
| `docs/ROADMAP.md`      | Phased feature roadmap with progress tracking                  |
| `docs/FEATURES.md`     | Business/technical feature catalogue, UX for mobile guidelines |
| `docs/CONTRIBUTING.md` | Setup, dev commands, coding and testing conventions            |
| `docs/PACKAGING.md`    | Packaging checklist per platform                               |
| `docs/DOWNLOADS.md`    | Download links per platform                                    |

## Commands

```bash
pnpm install
pnpm dev          # Next.js dev server
pnpm run format   # prettier incl. prettier-plugin-tailwindcss
pnpm gen:sample   # regenerate src/lib/sample-data.ts from ../data/csv/*.csv
pnpm tauri:dev    # run the Tauri shell
pnpm tauri:build  # build desktop bundles
```

Seed/sample data lives in `packages/data/csv/*.csv` (source of truth, one file
per SQLite table with snake_case columns: `federations`, `players` — unique
people — `tournaments` — competition series — `tournament_editions` — one
running of a series — `tournament_tiebreakers`, `groups`, `participants` —
edition entries linking players to editions — `matches`, `games`). `federations`
is reference-only, not consumed by the app, and catalogue-only editions (no
participants or matches) are not emitted. The DB/CSV say `games`; the
`Match.sets` field in the app is the same thing. Edit the CSVs, then run
`pnpm gen:sample` to regenerate `src/lib/sample-data.ts`; never edit that file
by hand.

## Conventions

1. **Arrow functions** — `const Component: FC<Props> = ({ prop }) => (...)`
2. **Explicit types** — All props, state, and return types annotated
3. **Path aliases** — `@/*` maps to `src/*`
4. **DaisyUI classes** — Use DaisyUI utility classes over raw Tailwind where
   possible
5. **Dark theme default** — `data-theme="night"` on `<html>`
6. **Prettier** — Run `pnpm run format` before commit
7. **Atomic design** — atoms → molecules → organisms → templates
8. **Console logging** — `console.log('[OpenSwissManager]', ...)` in
   development, stripped in production via `compiler.removeConsole`
9. **Mock delay** — Simulate network latency with `NEXT_PUBLIC_MOCK_DELAY`
   (default 800ms)

## Validation

`pnpm run format` + `pnpm lint`/`typecheck` before commit; exercise the Tauri
shell for `src-tauri/` changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may
all differ from your training data. Read the relevant guide in
`node_modules/next/dist/docs/` (resolved from this file's directory; in
monorepos the `next` package may not be visible from the repo root) before
writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at
`node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a
diff only re-creates the uncommitted change; committing it with your work keeps
the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during
`next dev` or `next build` are part of the `experimental.agentUpgrade` workflow.
Follow these reminders' instructions while respecting user instructions
declining upgrades.

<!-- END:nextjs-agent-upgrade -->
