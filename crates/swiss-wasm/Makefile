PKG := pkg

.PHONY: build-wasm clean

build-wasm:
	cargo build --release --target wasm32-unknown-unknown
	wasm-bindgen --target web --out-dir $(PKG) ../../target/wasm32-unknown-unknown/release/swiss_wasm.wasm

clean:
	rm -rf $(PKG)
