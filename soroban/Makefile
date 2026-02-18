default: build

all: test

test: build
	cargo test

build:
	stellar contract build --optimize
	@ls -l target/wasm32v1-none/release/*.wasm

build-bindings:
	stellar contract bindings typescript --overwrite --wasm ./target/wasm32v1-none/release/lobby.wasm --output-dir ./bindings/lobby

fmt:
	cargo fmt --all

clean:
	cargo clean
