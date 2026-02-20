use crate::errors::ContractError;
use crate::game_hub_wasm::Client as GameHubClient;
use crate::storage::{admin, currency, extend_instance, fee, game, game_hub, index, vk, Game};
use crate::utils::deposit_funds;
use soroban_sdk::xdr::ToXdr;
use soroban_sdk::{contract, contractimpl, panic_with_error, Address, Bytes, BytesN, Env};
use ultrahonk_soroban_verifier::{UltraHonkVerifier, PROOF_BYTES};

trait ContractTrait {
    fn __constructor(e: Env, new_admin: Address, new_currency: Address, new_fee: u128, new_vk: Bytes, new_game_hub: Address);

    fn upgrade(e: Env, hash: BytesN<32>);

    fn create(e: Env, creator: Address) -> BytesN<32>;

    fn game(e: Env, id: BytesN<32>) -> Option<Game>;

    /// This method is called by the "opponent" to join an already created game
    fn join(e: Env, caller: Address, id: BytesN<32>);

    /// This method is called by a worker once two players have picked a card and want to start the game
    fn set_card(e: Env, caller: Address, id: BytesN<32>, card: BytesN<32>);

    /// This method is called by the person who believes it knows the card of the other player
    fn guess_card(e: Env, caller: Address, id: BytesN<32>, public_bytes: Bytes, proof_bytes: Bytes);
}

#[contract]
pub struct Contract;

#[contractimpl]
impl ContractTrait for Contract {
    fn __constructor(e: Env, new_admin: Address, new_currency: Address, new_fee: u128, new_vk: Bytes, new_game_hub: Address) {
        admin(&e, Some(new_admin.clone()));
        currency(&e, Some(new_currency));
        fee(&e, Some(new_fee));
        vk(&e, Some(new_vk));
        index(&e, Some(0));
        game_hub(&e, Some(new_game_hub));
        extend_instance(&e);
    }

    fn upgrade(e: Env, hash: BytesN<32>) {
        admin(&e, None).unwrap().require_auth();
        e.deployer().update_current_contract_wasm(hash);
        extend_instance(&e);
    }

    fn create(e: Env, creator: Address) -> BytesN<32> {
        creator.require_auth();

        deposit_funds(&e, &creator, &fee(&e, None).unwrap());
        let index: u128 = index(&e, Some(index(&e, None).unwrap() + 1)).unwrap();
        let id: BytesN<32> = e.crypto().keccak256(&index.to_xdr(&e)).to_bytes();

        let new_game: Game = game(
            &e,
            &id.clone(),
            Some(Game {
                id,
                index,
                creator,
                creator_card: None,
                opponent: None,
                opponent_card: None,
                winner: None,
                created_at: e.ledger().timestamp(),
                finished_at: None,
            }),
        )
        .unwrap();

        extend_instance(&e);

        new_game.id
    }

    fn game(e: Env, id: BytesN<32>) -> Option<Game> {
        extend_instance(&e);
        game(&e, &id, None)
    }

    fn join(e: Env, caller: Address, id: BytesN<32>) {
        extend_instance(&e);
        caller.require_auth();
        let mut saved_game: Game = game(&e, &id, None).unwrap_or_else(|| panic_with_error!(&e, ContractError::GameDoesntExist));
        if saved_game.opponent.is_some() {
            panic_with_error!(&e, ContractError::CanNotJoinGame);
        }
        deposit_funds(&e, &caller, &fee(&e, None).unwrap());
        saved_game.opponent = Some(caller);
        game(&e, &id, Some(saved_game));
    }

    fn set_card(e: Env, caller: Address, id: BytesN<32>, card: BytesN<32>) {
        extend_instance(&e);
        let mut saved_game: Game = game(&e, &id, None).unwrap();

        let is_creator: bool = if caller == saved_game.creator {
            true
        } else if caller == saved_game.clone().opponent.unwrap() {
            false
        } else {
            panic_with_error!(&e, ContractError::InvalidCaller);
        };

        if is_creator {
            if saved_game.creator_card.is_some() {
                panic_with_error!(&e, ContractError::CardAlreadySet);
            }
            saved_game.creator.require_auth();
            saved_game.creator_card = Some(card);
        } else {
            if saved_game.opponent_card.is_some() {
                panic_with_error!(&e, ContractError::CardAlreadySet);
            }
            saved_game.opponent.clone().unwrap().require_auth();
            saved_game.opponent_card = Some(card);
        }

        if saved_game.creator_card.is_some() && saved_game.opponent_card.is_some() {
            GameHubClient::new(&e, &game_hub(&e, None).unwrap()).start_game(
                &e.current_contract_address(),
                &(saved_game.index as u32),
                &saved_game.creator,
                &saved_game.clone().opponent.unwrap(),
                &1,
                &1,
            );
        }

        game(&e, &id, Some(saved_game));
    }

    fn guess_card(e: Env, caller: Address, id: BytesN<32>, public_bytes: Bytes, proof_bytes: Bytes) {
        caller.require_auth();

        let mut saved_game: Game = game(&e, &id, None).unwrap_or_else(|| panic_with_error!(&e, ContractError::GameDoesntExist));

        if saved_game.creator_card.is_none() || saved_game.opponent_card.is_none() {
            panic_with_error!(&e, ContractError::GameHasNotStarted);
        }

        if saved_game.winner.is_some() {
            panic_with_error!(&e, ContractError::GameAlreadyFinished);
        }

        let is_creator: bool = if caller == saved_game.creator {
            true
        } else if caller == saved_game.clone().opponent.unwrap() {
            false
        } else {
            panic_with_error!(&e, ContractError::InvalidCaller);
        };

        let mut target_card: [u8; 32] = [0u8; 32];
        for i in 0..16 {
            target_card[i] = public_bytes.get_unchecked(i as u32 + 16);
            target_card[i + 16] = public_bytes.get_unchecked(i as u32 + 48);
        }

        let guessing_card: BytesN<32> = if !is_creator {
            saved_game.clone().creator_card.unwrap()
        } else {
            saved_game.clone().opponent_card.unwrap()
        };

        if proof_bytes.len() as usize != PROOF_BYTES {
            panic_with_error!(&e, ContractError::InvalidProofLen);
        }

        let verifier: UltraHonkVerifier = match UltraHonkVerifier::new(&e, &vk(&e, None).unwrap()) {
            Ok(v) => v,
            Err(_) => panic_with_error!(&e, ContractError::VkParseError),
        };

        let verification_result = verifier.verify(&proof_bytes, &public_bytes);

        if verification_result.is_err() || &Bytes::from_array(&e, &target_card) != guessing_card.as_bytes() {
            saved_game.winner = if !is_creator {
                Some(saved_game.creator.clone())
            } else {
                Some(saved_game.opponent.clone().unwrap())
            };
        } else {
            saved_game.winner = if is_creator {
                Some(saved_game.creator.clone())
            } else {
                Some(saved_game.opponent.clone().unwrap())
            };
        }

        saved_game.finished_at = Some(e.ledger().timestamp());

        GameHubClient::new(&e, &game_hub(&e, None).unwrap()).end_game(
            &(saved_game.index as u32),
            &(saved_game.clone().winner.unwrap() == saved_game.creator),
        );

        game(&e, &saved_game.id.clone(), Some(saved_game));
    }
}
