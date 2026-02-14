use crate::errors::ContractError;
use crate::storage::currency;
use soroban_sdk::{panic_with_error, token, Address, Env, TryFromVal, Val};

pub const SCALAR_7: u128 = 1_0000000u128;
pub const LEDGER_DAY: u32 = 17280u32;
pub const LEDGER_WEEK: u32 = LEDGER_DAY * 7;
pub const LEDGER_MONTH: u32 = LEDGER_DAY * 30;

pub fn persistent_consumer<K, V>(e: &Env, k: K, v: Option<V>) -> Option<V>
where
    Val: TryFromVal<Env, K>,
    Val: TryFromVal<Env, V>,
    V: TryFromVal<Env, Val>,
{
    if let Some(v) = v {
        e.storage().persistent().set(&k, &v);
        e.storage().persistent().extend_ttl(&k, LEDGER_WEEK, LEDGER_MONTH);
    }
    e.storage().persistent().get(&k)
}

pub fn instance_consumer<K, V>(e: &Env, k: K, v: Option<V>) -> Option<V>
where
    Val: TryFromVal<Env, K>,
    Val: TryFromVal<Env, V>,
    V: TryFromVal<Env, Val>,
{
    if let Some(v) = v {
        e.storage().instance().set(&k, &v);
    }
    e.storage().instance().get(&k)
}

pub fn deposit_funds(e: &Env, from: &Address, amount: &u128) {
    // This function assumes prior authorization of the operator and validation of amounts.
    let token_client: token::Client = token::Client::new(e, &currency(&e, None).unwrap());

    let result = token_client.try_transfer(from, &e.current_contract_address(), &(amount.clone() as i128));

    if result.is_err() {
        panic_with_error!(&e, ContractError::DepositFailed);
    }
}

pub fn withdraw_funds(e: &Env, to: &Address, amount: &u128) {
    // This function assumes prior authorization of the operator and validation of amounts.
    let token_client: token::Client = token::Client::new(e, &currency(&e, None).unwrap());

    let result = token_client.try_transfer(&e.current_contract_address(), to, &(amount.clone() as i128));

    if result.is_err() {
        panic_with_error!(&e, ContractError::WithdrawFailed);
    }
}
