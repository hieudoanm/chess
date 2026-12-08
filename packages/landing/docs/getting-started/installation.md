# Installation

## Prebuilt binary

```bash
curl -fsSL https://github.com/hieudoanm/open.swiss.manager/raw/master/scripts/install.sh | bash
```

Installs `swiss-manager` to `~/.local/bin` (or a writable system directory).

Or download a binary directly from the
[releases page](https://github.com/hieudoanm/open.swiss.manager/releases/latest).

## From source

```bash
git clone https://github.com/hieudoanm/open.swiss.manager.git
cd open.swiss.manager
cargo build --release -p swiss-cli
./target/release/swiss-manager --help
```

Rust stable is the only requirement.
