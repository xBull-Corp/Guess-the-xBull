#![no_std]

mod game_hub_wasm {
    use soroban_sdk::contractimport;
    contractimport!(file = "game_hub.wasm");
}

mod contract;
mod errors;
mod storage;
mod test;
mod utils;
