use dep::keccak256::keccak256;

fn main(guess_hash: [u8; 32], salt: [u8; 32], answer_hash: [u8; 32]) -> pub (Field, Field) {
    let input: [u8; 64] = guess_hash.concat(salt);
    let hash_result: [u8; 32] = keccak256(input, input.len());
    assert(hash_result == answer_hash);

    let mut part_a = [0u8; 16];
    let mut part_b = [0u8; 16];

    for i in 0..16 {
        part_a[i] = answer_hash[i];
        part_b[i] = answer_hash[i + 16];
    }

    (Field::from_be_bytes(part_a), Field::from_be_bytes(part_b))
}
