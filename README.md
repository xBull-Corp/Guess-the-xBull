# Guess the xBull

It's a game where you need to guess what is the xBull NFT the other player is
currently holding, it uses Zero Knowledge to prevent the leak of the current
players holding and Smart Contracts to handle the bets and winners.

## Project Structure

The project is separated in 4 different "techs", they are distributed like this:

- WebApp: Angular app.
- Server: Deno app with Hono framework.
- Circuit: Noir.
- Soroban: Rust based smart contracts.

## Zk Hackathon

This open source project was created as a learning experience by participating
in the
[Stellar ZK Gaming hackathon](https://dorahacks.io/hackathon/stellar-hacks-zk-gaming/detail).
