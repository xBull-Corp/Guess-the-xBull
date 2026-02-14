use crate::utils::{instance_consumer, persistent_consumer, LEDGER_MONTH, LEDGER_WEEK};
use soroban_sdk::{contracttype, Address, Bytes, BytesN, Env};

#[contracttype]
pub enum StorageKeys {
    Admin,            // -> Address
    Currency,         // -> Address
    Treasury,         // -> Address
    Fee,              // -> u128
    Game(BytesN<32>), // -> Game
    Worker(u32),      // -> Game
    Vk,               // -> Bytes
}

pub fn admin(e: &Env, value: Option<Address>) -> Option<Address> {
    instance_consumer(&e, StorageKeys::Admin, value)
}

pub fn currency(e: &Env, value: Option<Address>) -> Option<Address> {
    instance_consumer(&e, StorageKeys::Currency, value)
}

pub fn treasury(e: &Env, value: Option<Address>) -> Option<Address> {
    instance_consumer(&e, StorageKeys::Treasury, value)
}

pub fn fee(e: &Env, value: Option<u128>) -> Option<u128> {
    instance_consumer(&e, StorageKeys::Fee, value)
}

pub fn vk(e: &Env, value: Option<Bytes>) -> Option<Bytes> {
    instance_consumer(&e, StorageKeys::Vk, value)
}

pub fn extend_instance(e: &Env) {
    e.storage().instance().extend_ttl(LEDGER_WEEK, LEDGER_MONTH);
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct Game {
    pub id: BytesN<32>,
    pub creator: Address,
    // This is the keccak256 result, not the original hashed id of the card
    pub creator_card: Option<BytesN<32>>,
    pub opponent: Option<Address>,
    // This is the keccak256 result, not the original hashed id of the card
    pub opponent_card: Option<BytesN<32>>,
    pub winner: Option<Address>,
    pub bet: u128,
    pub created_at: u64,
    pub finished_at: Option<u64>,
}

pub fn game(e: &Env, id: &BytesN<32>, value: Option<Game>) -> Option<Game> {
    persistent_consumer(&e, &StorageKeys::Game(id.clone()), value)
}

pub fn get_worker(e: &Env, index: u32) -> Option<Address> {
    persistent_consumer(&e, StorageKeys::Worker(index), None)
}

pub fn set_worker(e: &Env, index: u32, value: Option<Address>) {
    match value {
        None => e.storage().persistent().remove(&StorageKeys::Worker(index)),
        Some(address) => {
            persistent_consumer(&e, StorageKeys::Worker(index), Some(address));
        }
    }
}
