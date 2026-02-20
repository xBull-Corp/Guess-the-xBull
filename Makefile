# This will build everything needed to have a full local set up (not including servers, it assumes it will be tested on TESTNET)
# stellar contract build --manifest-path ./soroban/Cargo.toml --out-dir ./soroban/target --optimize
build:
	@echo "Building Soroban contracts"
	@echo "----"
	@echo "----"
	$(MAKE) -C soroban build
	@echo "----"
	@echo "----"
	@echo "Building Nargo circuits, keys and proofs"
	@echo "----"
	@echo "----"
	$(MAKE) -C circuit build
	@echo "----"
	@echo "----"
	@echo "Copying required files"
	@echo "----"
	@echo "----"
	cp ./circuit/target/validator_circuit.json ./webapp/public/

