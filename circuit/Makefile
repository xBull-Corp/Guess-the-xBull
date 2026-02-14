build_test_data:
	rm -rf target
	nargo compile
	nargo execute
	bb write_vk -b ./target/validator_circuit.json --scheme ultra_honk --oracle_hash keccak -o ./target
	bb prove -b ./target/validator_circuit.json -w ./target/validator_circuit.gz --scheme ultra_honk --oracle_hash keccak -o ./target