# packages/landing

Landing site + documentation for OpenSwissManager — Next.js 16 (App Router)
static export (`output: "export"`), Tailwind CSS v4 + DaisyUI 5, deployed to
GitHub Pages at <https://hieudoanm.github.io/open.swiss.manager/>
(`basePath`/`assetPrefix` are `/open.swiss.manager` in production builds).

## Commands

```bash
pnpm install
pnpm run dev       # dev server (basePath applies in production builds)
pnpm run build     # static export → out/
pnpm run lint      # eslint
pnpm run typecheck # tsc --noEmit
pnpm run test      # vitest run
```

## Structure

```text
src/app/           # App Router pages
  page.tsx         # landing page
  downloads/       # release downloads page
  docs/[[...slug]]/ # documentation rendered from docs/
src/components/    # shared molecules (Navbar, Hero, Features, CTA, Footer, ...)
docs/              # Markdown documentation sources
  getting-started/ # installation, quickstart
  guides/          # UCI protocol, MCP server, install guides
  concepts/        # board/move generation, search/evaluation
public/            # favicon, logo, og image, robots.txt, humans.txt
out/               # static export uploaded to GitHub Pages by CI
```

The shared molecule components under `src/components/molecules/` are kept
byte-identical across the `hieudoanm/*/packages/landing` repos — pass content
via props instead of forking them.

## Deployment

CI (`landing-build` / `landing-deploy` jobs in `.github/workflows/ci.yaml`)
typechecks, lints, and builds the static export on every push/PR, and deploys
`out/` to GitHub Pages on `master`.
