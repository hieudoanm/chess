#!/usr/bin/env bash
#
# install-local.sh — Build (if needed) and install swiss-manager from this checkout.
#
# Unlike install.sh (which downloads a prebuilt release), this script always
# installs artifacts produced by the local working tree, making it suitable
# for development and testing local changes.
#
# Usage:
#   ./scripts/install-local.sh [--cli] [DEST]
#   INSTALL_DIR=/usr/local/bin ./scripts/install-local.sh
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

ts() { date '+%Y-%m-%dT%H:%M:%S%z'; }
log()   { printf '[%s] [INFO ] %s\n' "$(ts)" "$*"; }
warn()  { printf '[%s] [WARN ] %s\n' "$(ts)" "$*" >&2; }
error() { printf '[%s] [ERROR] %s\n' "$(ts)" "$*" >&2; }
die()   { error "$*"; exit 1; }

usage() {
  cat <<'EOF'
Usage: install-local.sh [--cli] [DEST]

  --cli        Build the swiss-manager CLI from source and install it (default)

DEST overrides INSTALL_DIR (default: ~/.local/bin).
EOF
  exit "${1:-0}"
}

# --- Parse arguments -------------------------------------------------------
MODE=cli
DEST=""
INSTALL_DIR="${INSTALL_DIR:-$HOME/.local/bin}"
for arg in "$@"; do
  case "$arg" in
    --cli)     MODE=cli ;;
    -h|--help) usage 0 ;;
    --*)       die "Unknown flag: $arg" ;;
    *)         [ -z "$DEST" ] && DEST="$arg" || die "Unexpected argument: $arg" ;;
  esac
done
[ -n "$DEST" ] && INSTALL_DIR="$DEST"

# --- Detect platform ---------------------------------------------------------
OS="$(uname -s)"
ARCH="$(uname -m)"
case "$ARCH" in
    x86_64 | amd64) ARCH="x86_64" ;;
    arm64 | aarch64) ARCH="aarch64" ;;
esac
OS_LOWER="$(echo "$OS" | tr '[:upper:]' '[:lower:]')"
echo "Detected platform: ${OS_LOWER}-${ARCH}, mode: ${MODE}"

case "$OS_LOWER" in
    darwin | linux) ;;
    *)
        echo "warning: untested platform '${OS}'; continuing anyway" >&2
        ;;
esac

# --- CLI ---------------------------------------------------------------------
install_cli() {
    local binary="$REPO_ROOT/target/release/swiss-manager"

    # --- Ensure a fresh release build exists ---------------------------------
    needs_build=0
    if [[ ! -x "$binary" ]]; then
        needs_build=1
        echo "No release build found at target/release/swiss-manager"
    elif [[ Cargo.toml -nt "$binary" || Cargo.lock -nt "$binary" ]] \
        || [[ -n "$(find crates -type f -name '*.rs' -newer "$binary" -print -quit 2>/dev/null)" ]]; then
        needs_build=1
        echo "Release build is stale (sources changed since last build)"
    fi

    if [[ "$needs_build" -eq 1 ]]; then
        command -v cargo >/dev/null 2>&1 || \
            die "cargo not found; install the Rust toolchain from https://rustup.rs"
        echo "Building release binary (this may take a while)..."
        (cd "$REPO_ROOT" && cargo build --release -p swiss-cli)
    fi

    [[ -x "$binary" ]] || die "build finished but $binary is missing"

    # --- Install (always overwrite: force fresh install) ----------------------
    mkdir -p "$INSTALL_DIR"
    install -m 0755 "$binary" "$INSTALL_DIR/swiss-manager"
    echo "Installed swiss-manager to $INSTALL_DIR/swiss-manager"

    # A different `swiss-manager` earlier on PATH would shadow this install.
    # Warn instead of silently installing a binary the user cannot reach.
    if command -v swiss-manager >/dev/null 2>&1; then
        resolved="$(command -v swiss-manager)"
        if [[ "$resolved" != "$INSTALL_DIR/swiss-manager" ]]; then
            echo "warning: \`swiss-manager\` currently resolves to $resolved, not $INSTALL_DIR/swiss-manager" >&2
            echo "         reinstall with a directory earlier on PATH, e.g.:" >&2
            echo "           INSTALL_DIR=\$HOME/bin ./scripts/install-local.sh" >&2
        fi
    else
        case ":$PATH:" in
            *":$INSTALL_DIR:"*) ;;
            *)
                echo "warning: $INSTALL_DIR is not on PATH; add it or invoke $INSTALL_DIR/swiss-manager directly" >&2
                ;;
        esac
    fi

    "$INSTALL_DIR/swiss-manager" --help >/dev/null
}

case "$MODE" in
    cli)     install_cli ;;
esac
