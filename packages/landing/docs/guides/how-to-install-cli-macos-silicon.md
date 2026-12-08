# How to install the swiss-manager CLI on macOS (Apple Silicon)

For Macs with an M-series chip (arm64). The Swiss-system tournament manager CLI

## Option 1: install script (recommended)

```sh
curl -fsSL https://github.com/hieudoanm/open.swiss.manager/raw/master/scripts/install.sh | bash
```

The script detects `macos/arm64` and downloads
`cli-swiss-manager-aarch64-apple-darwin` from the
[latest release](https://github.com/hieudoanm/open.swiss.manager/releases/latest).
It installs to `~/.local/bin/swiss-manager` — override with `INSTALL_DIR=/path`.

## Option 2: manual download

1. Open the
   [downloads page](https://hieudoanm.github.io/open.swiss.manager/downloads/)
   and download **macOS (Silicon)** under **CLI** —
   `cli-swiss-manager-aarch64-apple-darwin`.
2. Make it executable and move it onto your `PATH`:

```sh
chmod +x cli-swiss-manager-aarch64-apple-darwin
mv cli-swiss-manager-aarch64-apple-darwin ~/.local/bin/swiss-manager
```

3. Verify:

```sh
swiss-manager --version
```

## Troubleshooting

- `swiss-manager: command not found` — the install directory is not on your
  `PATH`. Add `export PATH="$HOME/.local/bin:$PATH"` to your shell profile.
- Gatekeeper warning — the binary is unsigned. Right-click → Open, or run
  `xattr -d com.apple.quarantine` on the installed binary.
