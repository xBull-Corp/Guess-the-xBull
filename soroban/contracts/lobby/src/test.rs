#![cfg(test)]

use crate::contract::{Contract, ContractArgs, ContractClient};
use crate::game_hub_wasm::WASM as GameHubWASM;
use crate::storage::Game;
use crate::utils::SCALAR_7;
use soroban_sdk::testutils::{Address as _, Ledger, MockAuth, MockAuthInvoke, StellarAssetContract};
use soroban_sdk::xdr::ToXdr;
use soroban_sdk::{token, Address, Bytes, BytesN, Env, IntoVal};
use ultrahonk_soroban_verifier::PROOF_BYTES;

#[test]
fn test_flow() {
    let e: Env = Env::default();
    e.ledger().set_timestamp(5000);

    let admin: Address = Address::generate(&e);
    let vk_raw: &[u8] = include_bytes!("./../../../../circuit/target/vk");
    let vk_bytes: Bytes = Bytes::from_slice(&e, &vk_raw);
    let proof_raw: &[u8] = include_bytes!("./../../../../circuit/target/proof");
    assert_eq!(proof_raw.len(), PROOF_BYTES);
    let proof_bytes: Bytes = Bytes::from_slice(&e, &proof_raw);
    let public_inputs_raw: &[u8] = include_bytes!("./../../../../circuit/target/public_inputs");
    let public_inputs_bytes: Bytes = Bytes::from_slice(&e, &public_inputs_raw);

    let currency: StellarAssetContract = e.register_stellar_asset_contract_v2(Address::generate(&e));
    let currency_sac: token::StellarAssetClient = token::StellarAssetClient::new(&e, &currency.address());
    let currency_client: token::Client = token::Client::new(&e, &currency.address());

    let fee: u128 = 50000000u128;
    let game_hub: Address = Address::from_str(&e, "CB4VZAT2U3UC6XFK3N23SKRF2NDCMP3QHJYMCHHFMZO7MRQO6DQ2EMYG");

    e.register_at(&game_hub, GameHubWASM, ());

    let contract_id: Address = e.register(
        Contract,
        ContractArgs::__constructor(&admin, &currency.address(), &fee, &vk_bytes, &game_hub),
    );
    let contract: ContractClient = ContractClient::new(&e, &contract_id);

    let pre_computed_game_1_id: BytesN<32> = BytesN::from_array(
        &e,
        &[
            1, 64, 225, 25, 92, 57, 239, 134, 97, 201, 29, 230, 32, 26, 197, 136, 228, 217, 79, 119, 176, 43, 17, 96, 137, 34, 74, 101,
            197, 72, 162, 74,
        ],
    );

    let pre_computed_game_2_id: BytesN<32> = BytesN::from_array(
        &e,
        &[
            83, 180, 169, 141, 120, 218, 182, 255, 29, 109, 217, 146, 191, 224, 206, 34, 172, 92, 251, 68, 143, 246, 66, 233, 37, 103, 47,
            78, 198, 28, 199, 42,
        ],
    );

    let player_1: Address = Address::from_str(&e, "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK3IM");
    let player_2: Address = Address::from_str(&e, "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMDR4");
    let player_3: Address = Address::from_str(&e, "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOLZM");
    let player_4: Address = Address::from_str(&e, "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARQG5");

    currency_sac.mock_all_auths().mint(&player_1, &(SCALAR_7 as i128 * 200));
    currency_sac.mock_all_auths().mint(&player_2, &(SCALAR_7 as i128 * 200));
    currency_sac.mock_all_auths().mint(&player_3, &(SCALAR_7 as i128 * 200));
    currency_sac.mock_all_auths().mint(&player_4, &(SCALAR_7 as i128 * 200));

    assert!(contract.try_create(&player_1).is_err());

    let game_1_id: BytesN<32> = contract
        .mock_auths(&[MockAuth {
            address: &player_1,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "create",
                args: (player_1.clone(),).into_val(&e),
                sub_invokes: &[MockAuthInvoke {
                    contract: &currency.address(),
                    fn_name: "transfer",
                    args: (player_1.clone(), contract_id.clone(), fee as i128).into_val(&e),
                    sub_invokes: &[],
                }],
            },
        }])
        .create(&player_1);

    assert_eq!(pre_computed_game_1_id, game_1_id);

    let game_2_id: BytesN<32> = contract.mock_all_auths().create(&player_3);

    assert_eq!(pre_computed_game_2_id, game_2_id);

    assert_ne!(game_1_id, game_2_id);

    let mut game_1: Game = contract.game(&game_1_id).unwrap();

    assert_eq!(game_1.id, game_1_id);
    assert_eq!(game_1.created_at, 5000);
    assert_eq!(game_1.creator, player_1);
    assert_eq!(game_1.creator_card, None);
    assert_eq!(game_1.opponent_card, None);
    assert_eq!(game_1.winner, None);
    assert_eq!(game_1.finished_at, None);

    assert!(contract.try_join(&player_2, &game_1_id).is_err());

    contract
        .mock_auths(&[MockAuth {
            address: &player_2,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "join",
                args: (player_2.clone(), game_1_id.clone()).into_val(&e),
                sub_invokes: &[MockAuthInvoke {
                    contract: &currency.address(),
                    fn_name: "transfer",
                    args: (player_2.clone(), contract_id.clone(), fee as i128).into_val(&e),
                    sub_invokes: &[],
                }],
            },
        }])
        .join(&player_2, &game_1_id);

    game_1 = contract.game(&game_1_id).unwrap();

    assert_eq!(game_1.opponent.unwrap(), player_2);
    assert_eq!(currency_client.balance(&contract_id), fee as i128 * 3);

    let player_1_card_og: BytesN<32> = BytesN::from_array(
        &e,
        &[
            51, 218, 134, 63, 110, 194, 100, 58, 190, 176, 78, 101, 228, 108, 99, 11, 57, 18, 245, 84, 113, 93, 215, 37, 235, 232, 164, 76,
            44, 78, 116, 126,
        ],
    );
    let player_1_hash: [u8; 32] = e.crypto().keccak256(&player_1.clone().to_xdr(&e)).to_array();
    let mut player_1_card_hash_input: [u8; 64] = [0; 64];
    player_1_card_hash_input[0..32].copy_from_slice(&player_1_card_og.to_array());
    player_1_card_hash_input[32..].copy_from_slice(&player_1_hash);
    let player_1_card_hash: [u8; 32] = e.crypto().keccak256(&Bytes::from_slice(&e, &player_1_card_hash_input)).to_array();

    let mut player_1_card_input: [u8; 64] = [0u8; 64];
    player_1_card_input[0..32].copy_from_slice(&player_1_card_hash);
    player_1_card_input[32..].copy_from_slice(&game_1_id.to_array());

    let player_1_card: BytesN<32> = e.crypto().keccak256(&Bytes::from_array(&e, &player_1_card_input)).to_bytes();

    let player_2_card_og: BytesN<32> = BytesN::from_array(
        &e,
        &[
            150, 86, 208, 104, 126, 91, 158, 154, 148, 79, 42, 80, 78, 12, 120, 79, 192, 220, 53, 57, 201, 31, 136, 133, 14, 208, 221, 101,
            95, 113, 218, 166,
        ],
    );
    let player_2_card_hash: [u8; 32] = e.crypto().keccak256(&player_2_card_og.to_bytes()).to_array();
    let mut player_2_card_input: [u8; 64] = [0; 64];
    player_2_card_input[..32].copy_from_slice(&player_2_card_hash);
    player_2_card_input[32..].copy_from_slice(&game_2_id.to_array());

    let player_2_card: BytesN<32> = e.crypto().keccak256(&Bytes::from_array(&e, &player_2_card_input)).to_bytes();

    assert!(contract.try_set_card(&player_1, &game_1_id, &player_1_card).is_err());

    assert!(contract
        .mock_auths(&[MockAuth {
            address: &player_2,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "set_card",
                args: (player_1.clone(), game_1_id.clone(), player_1_card.clone()).into_val(&e),
                sub_invokes: &[],
            },
        }])
        .try_set_card(&player_1, &game_1_id, &player_1_card)
        .is_err());

    contract
        .mock_auths(&[MockAuth {
            address: &player_1,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "set_card",
                args: (player_1.clone(), game_1_id.clone(), player_1_card.clone()).into_val(&e),
                sub_invokes: &[],
            },
        }])
        .set_card(&player_1, &game_1_id, &player_1_card);

    contract
        .mock_auths(&[MockAuth {
            address: &player_2,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "set_card",
                args: (player_2.clone(), game_1_id.clone(), player_2_card.clone()).into_val(&e),
                sub_invokes: &[],
            },
        }])
        .set_card(&player_2, &game_1_id, &player_2_card);

    game_1 = contract.game(&game_1_id).unwrap();

    assert_eq!(game_1.creator_card.unwrap(), player_1_card);
    assert_eq!(game_1.opponent_card.unwrap(), player_2_card);

    e.cost_estimate().budget().reset_default();

    assert!(contract
        .try_guess_card(&player_2, &game_1_id, &public_inputs_bytes, &proof_bytes)
        .is_err());

    contract
        .mock_auths(&[MockAuth {
            address: &player_2,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "guess_card",
                args: (
                    player_2.clone(),
                    game_1_id.clone(),
                    public_inputs_bytes.clone(),
                    proof_bytes.clone(),
                )
                    .into_val(&e),
                sub_invokes: &[],
            },
        }])
        .guess_card(&player_2, &game_1_id, &public_inputs_bytes, &proof_bytes);

    game_1 = contract.game(&game_1_id).unwrap();

    assert_eq!(game_1.winner.unwrap(), player_2);
    assert_eq!(game_1.finished_at.is_some(), true);
}
