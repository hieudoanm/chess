# How to install the swiss-manager CLI on Windows

For 64-bit Windows. The Swiss-system tournament manager CLI

The release binary is a native `.exe`. The install script is bash, so on Windows
run it from **Git Bash** or **WSL** — or download the binary manually.

## Option 1: install script (recommended)

```sh
curl -fsSL https://github.com/hieudoanm/open.swiss.manager/raw/master/scripts/install.sh | bash
```

The script detects Windows and downloads
`cli-swiss-manager-x86_64-pc-windows-msvc.exe`, installing it to
`~/.local/bin/swiss-manager` (or the path you pass as `INSTALL_DIR`).

## Option 2: manual download

1. Open the
   [downloads page](https://hieudoanm.github.io/open.swiss.manager/downloads/)
   and download **Windows** under **CLI** —
   `cli-swiss-manager-x86_64-pc-windows-msvc.exe`.
2. Rename it to `swiss-manager.exe` and place it in a directory on your `PATH`
   (for example `%LOCALAPPDATA%\Programs\swiss-manager\` or `C:\tools\`).
3. Open a new terminal and verify:

```powershell
swiss-manager --version
```

## Troubleshooting

- `swiss-manager is not recognized` — the directory is not on `PATH`. Add it via
  Settings → Environment Variables, or call the binary by full path.
- SmartScreen warning — the binary is unsigned. Choose **More info → Run
  anyway**.
