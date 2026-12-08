#!/usr/bin/env bash
set -euo pipefail

BASE_URL="https://github.com/hieudoanm/open.swiss.manager/releases/download/latest"

ts() { date '+%Y-%m-%dT%H:%M:%S%z'; }

log()   { printf '[%s] [INFO ] %s\n' "$(ts)" "$*"; }
warn()  { printf '[%s] [WARN ] %s\n' "$(ts)" "$*" >&2; }
error() { printf '[%s] [ERROR] %s\n' "$(ts)" "$*" >&2; }
die()   { error "$*"; exit 1; }

usage() {
  cat <<'EOF'
Usage: install.sh [--cli|--desktop] [DEST]

  --cli        Install the swiss-manager CLI binary (default)
  --desktop    Download the OpenSwissManager desktop installer for this platform

DEST is the install path for --cli, or the download directory for --desktop.
EOF
  exit "${1:-0}"
}

# --- Parse arguments -------------------------------------------------------
MODE=cli
DEST=""
for arg in "$@"; do
  case "$arg" in
    --cli)     MODE=cli ;;
    --desktop) MODE=desktop ;;
    -h|--help) usage 0 ;;
    --*)       die "Unknown flag: $arg" ;;
    *)         [ -z "$DEST" ] && DEST="$arg" || die "Unexpected argument: $arg" ;;
  esac
done

# --- Detect the OS ---------------------------------------------------------
case "$(uname -s)" in
  Linux*)   OS=linux ;;
  Darwin*)  OS=macos ;;
  MINGW*|MSYS*|CYGWIN*) OS=windows ;;
  *)        die "Unsupported OS: $(uname -s)" ;;
esac
ARCH="$(uname -m)"
case "$ARCH" in
  x86_64 | amd64) ARCH="x86_64" ;;
  arm64 | aarch64) ARCH="aarch64" ;;
esac
log "Detected OS: $OS ($ARCH), mode: $MODE"

download() { # url dest
  log "Downloading $1"
  curl -fsSL --retry 3 --retry-delay 2 "$1" -o "$2"
  log "Downloaded $(wc -c < "$2" | tr -d ' ') bytes"
}

# --- CLI binary ------------------------------------------------------------
install_cli() {
  local asset
  case "$OS/$ARCH" in
    macos/arm64)   asset=cli-swiss-manager-aarch64-apple-darwin ;;
    macos/x86_64)  asset=cli-swiss-manager-x86_64-apple-darwin ;;
    macos/*)       die "No macOS/$ARCH release asset; build from source with scripts/install-local.sh" ;;
    linux/x86_64)  asset=cli-swiss-manager-x86_64-unknown-linux-gnu ;;
    linux/arm64|linux/aarch64) asset=cli-swiss-manager-aarch64-unknown-linux-gnu ;;
    linux/*)       die "No linux/$ARCH release asset; build from source with scripts/install-local.sh" ;;
    windows/arm64|windows/aarch64) asset=cli-swiss-manager-aarch64-pc-windows-msvc.exe ;;
    windows/*)     asset=cli-swiss-manager-x86_64-pc-windows-msvc.exe ;;
    *)             die "Unsupported platform: $OS/$ARCH" ;;
  esac
  local url="$BASE_URL/$asset"

  # Pick a writable install destination.
  local dest="$DEST"
  if [ -z "$dest" ]; then
    dest="$(command -v swiss-manager 2>/dev/null || true)"
    if [ -n "$dest" ]; then
      log "Found existing install at $dest; will overwrite"
    elif [ "$OS" = "macos" ] && [ -d "/opt/homebrew/bin" ] && [ -w "/opt/homebrew/bin" ]; then
      dest="/opt/homebrew/bin/swiss-manager"
    elif [ "$OS" = "macos" ] && [ -d "/usr/local/bin" ] && [ -w "/usr/local/bin" ]; then
      dest="/usr/local/bin/swiss-manager"
    elif [ -d "$HOME/.local/bin" ]; then
      mkdir -p "$HOME/.local/bin"
      dest="$HOME/.local/bin/swiss-manager"
    elif [ "$OS" = "windows" ]; then
      dest="$HOME/bin/swiss-manager.exe"
      mkdir -p "$HOME/bin"
    else
      die "Could not find a writable install directory; pass one explicitly."
    fi
  fi

  local dest_dir
  dest_dir="$(dirname "$dest")"
  mkdir -p "$dest_dir"
  [ -w "$dest_dir" ] || die "$dest_dir is not writable"

  local tmp
  tmp="$(mktemp)"
  trap 'rm -f "$tmp"' EXIT
  download "$url" "$tmp"

  log "Installing to $dest"
  mv "$tmp" "$dest"
  chmod +x "$dest" 2>/dev/null || true
  log "Installed swiss-manager to $dest"

  if command -v "$dest" >/dev/null 2>&1; then
    log "Verifying install: $dest --version"
    "$dest" --version || true
  else
    log "Note: $dest is not on PATH yet. Add $dest_dir to your shell's PATH."
  fi
}

# --- Desktop app -----------------------------------------------------------
install_desktop() {
  local asset
  case "$OS/$ARCH" in
    macos/arm64)   asset=desktop-swiss-manager-aarch64-apple-darwin.dmg ;;
    macos/x86_64)  asset=desktop-swiss-manager-x86_64-apple-darwin.dmg ;;
    macos/*)       die "No macOS/$ARCH desktop asset" ;;
    linux/x86_64)  asset=desktop-swiss-manager-x86_64-unknown-linux-gnu.AppImage ;;
    linux/arm64|linux/aarch64) asset=desktop-swiss-manager-aarch64-unknown-linux-gnu.AppImage ;;
    linux/*)       die "No linux/$ARCH desktop asset" ;;
    windows/arm64|windows/aarch64) asset=desktop-swiss-manager-aarch64-pc-windows-msvc-setup.exe ;;
    windows/*)     asset=desktop-swiss-manager-x86_64-pc-windows-msvc-setup.exe ;;
    *)             die "Unsupported platform: $OS/$ARCH" ;;
  esac

  local dir="$DEST"
  [ -z "$dir" ] && dir="$HOME/Downloads"
  mkdir -p "$dir"
  download "$BASE_URL/$asset" "$dir/$asset"
  cat <<EOF

Downloaded $dir/$asset

Next steps: open the installer and follow the prompts.
EOF
}

case "$MODE" in
  cli)     install_cli ;;
  desktop) install_desktop ;;
esac
