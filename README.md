# Guess the xBull

It's a game where you need to guess what is the xBull NFT the other player is
currently holding, it uses Zero Knowledge to prevent the leak of the current
players holding and Smart Contracts to handle the bets and winners.

## Project Structure

The project is separated in 3 different "techs", they are distributed like this:

- WebApp: Angular app.
- Circuit: Noir.
- Soroban: Rust based smart contracts.

## Zk Hackathon

This open source project was created as a learning experience by participating
in the
[Stellar ZK Gaming hackathon](https://dorahacks.io/hackathon/stellar-hacks-zk-gaming/detail).

## IMPORTANT

Before we go into some details, let's first know some important facts of this code:

- Even tho we are using Zero Knowledge tech here, you should be aware that this implementation is subject to brute force attacks because of how little options there are in the game. If you use a similar circuit you must be sure that `guess_hash`is random enough and can not be easily guessed.
- The contract uses a predicted BytesN<32> value in the `Game(BytesN<32>)` ledger entry, this is an issue because if someone creates a game while another user was simulating and signing, it's possible the signed footprint is going to be wrong and the transaction will fail.
- This code has not been fully tested nor has been audited, it could have bugs and it's a game just for fun so keep that in mind if you are going to copy this code for a production app with money in it.

## How ZK is used in this game?

Guess the xBull is a game where two players need to guess the card picked by the other player, when a player picks a card we generate a hash where one of the inputs is `hash(hash(card_id), hash(address_xdr))`,
this value is not kept in the blockchain and thus is the value that must be guessed by the other player.

A player uses the circuit (found at `circuit/src/main.nr`) directly in the webapp to generate a proof once it thinks it knows the card, and sends it to the network. there the contract will check if is a valid proof and decide who is the winner based on that.

## Public values

The testnet contract is [CDKRTYQQQORGL5MFLNONSWNXOVXY26WLEI5XA5SP6BSUHULX2GF3L43R](https://stellar.expert/explorer/testnet/contract/CDKRTYQQQORGL5MFLNONSWNXOVXY26WLEI5XA5SP6BSUHULX2GF3L43R), to play you need to have a fully funded account in TESTNET.

