# assets/

Branding sources and demo media for chess.

## Layout

```text
assets/
├── branding/
│   ├── svg/    # canonical SVG sources (logo, favicon, square, og)
│   └── png/    # rendered PNGs — generated, do not edit by hand
├── pieces/
│   ├── svg/    # chess piece SVGs
│   └── png/    # rendered — generated
├── demo/
│   ├── svg/    # animated terminal demo (SMIL) + static terminal.svg frame
│   ├── png/    # rendered frames — generated
│   └── gif/    # demo.gif — generated
├── svg-to-png.sh    # every */svg/*.svg -> sibling */png/*.png (rsvg-convert)
└── sync-assets.sh   # branding SVGs -> packages/landing/public (+ og.png, favicon.ico)
```

## Brand mark

The logo/favicon glyph is the chess mark. When the mark changes, source the
glyph from a **`react-icons/pi` (Phosphor) icon SVG** — the same icon set the
landing page uses — not a hand-drawn path. Keep the brand's background colour
and stroke styling; regenerate PNGs afterwards.

## Regenerate

```bash
assets/svg-to-png.sh     # needs librsvg (brew install librsvg)
assets/sync-assets.sh    # needs rsvg-convert + ImageMagick for favicon.ico
```

`sync-assets.sh` copies the branding SVGs into `packages/landing/public/`,
renders `og.png`, and builds `favicon.ico` (16/32/48/256) with `magick`.
