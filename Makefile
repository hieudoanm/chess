.PHONY: all build test run clean fmt clippy check release

CARGO := cargo

all: build

build:
	$(CARGO) build

release:
	$(CARGO) build --release

test:
	$(CARGO) test

check:
	$(CARGO) check

fmt:
	$(CARGO) fmt

clippy:
	$(CARGO) clippy --all-targets -- -D warnings

clean:
	$(CARGO) clean

run:
	$(CARGO) run -p swiss-cli

swiss:
	$(CARGO) run -p swiss-cli --

ci: fmt clippy test build
