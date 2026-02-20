import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}




export const ContractError = {
  300: {message:"DepositFailed"},
  301: {message:"WithdrawFailed"},
  310: {message:"GameDoesntExist"},
  320: {message:"InvalidWorkerIndex"},
  330: {message:"CanNotJoinGame"},
  340: {message:"GameHasNotStarted"},
  350: {message:"GameAlreadyFinished"},
  360: {message:"InvalidProofLen"},
  370: {message:"VkParseError"},
  380: {message:"VerificationFailed"},
  400: {message:"InvalidProof"},
  410: {message:"InvalidCaller"},
  420: {message:"CardAlreadySet"}
}


export interface Game {
  created_at: u64;
  creator: string;
  creator_card: Option<Buffer>;
  finished_at: Option<u64>;
  id: Buffer;
  index: u128;
  opponent: Option<string>;
  opponent_card: Option<Buffer>;
  winner: Option<string>;
}

export type StorageKeys = {tag: "Admin", values: void} | {tag: "Currency", values: void} | {tag: "Fee", values: void} | {tag: "Game", values: readonly [Buffer]} | {tag: "Vk", values: void} | {tag: "Index", values: void} | {tag: "GameHub", values: void};

export interface Client {
  /**
   * Construct and simulate a game transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  game: ({id}: {id: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<Option<Game>>>

  /**
   * Construct and simulate a join transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  join: ({caller, id}: {caller: string, id: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a create transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  create: ({creator}: {creator: string}, options?: MethodOptions) => Promise<AssembledTransaction<Buffer>>

  /**
   * Construct and simulate a upgrade transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  upgrade: ({hash}: {hash: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a set_card transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  set_card: ({caller, id, card}: {caller: string, id: Buffer, card: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a guess_card transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  guess_card: ({caller, id, public_bytes, proof_bytes}: {caller: string, id: Buffer, public_bytes: Buffer, proof_bytes: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

}
export class Client extends ContractClient {
  static override async deploy<T = Client>(
    /** Constructor/Initialization Args for the contract's `__constructor` method */
    {new_admin, new_currency, new_fee, new_vk, new_game_hub}: {new_admin: string, new_currency: string, new_fee: u128, new_vk: Buffer, new_game_hub: string},
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
      /** The hash of the Wasm blob, which must already be installed on-chain. */
      wasmHash: Buffer | string;
      /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
      salt?: Buffer | Uint8Array;
      /** The format used to decode `wasmHash`, if it's provided as a string. */
      format?: "hex" | "base64";
    }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy({new_admin, new_currency, new_fee, new_vk, new_game_hub}, options)
  }
  constructor(public override readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAABAAAAAAAAAAAAAAADUNvbnRyYWN0RXJyb3IAAAAAAAANAAAAAAAAAA1EZXBvc2l0RmFpbGVkAAAAAAABLAAAAAAAAAAOV2l0aGRyYXdGYWlsZWQAAAAAAS0AAAAAAAAAD0dhbWVEb2VzbnRFeGlzdAAAAAE2AAAAAAAAABJJbnZhbGlkV29ya2VySW5kZXgAAAAAAUAAAAAAAAAADkNhbk5vdEpvaW5HYW1lAAAAAAFKAAAAAAAAABFHYW1lSGFzTm90U3RhcnRlZAAAAAAAAVQAAAAAAAAAE0dhbWVBbHJlYWR5RmluaXNoZWQAAAABXgAAAAAAAAAPSW52YWxpZFByb29mTGVuAAAAAWgAAAAAAAAADFZrUGFyc2VFcnJvcgAAAXIAAAAAAAAAElZlcmlmaWNhdGlvbkZhaWxlZAAAAAABfAAAAAAAAAAMSW52YWxpZFByb29mAAABkAAAAAAAAAANSW52YWxpZENhbGxlcgAAAAAAAZoAAAAAAAAADkNhcmRBbHJlYWR5U2V0AAAAAAGk",
        "AAAAAQAAAAAAAAAAAAAABEdhbWUAAAAJAAAAAAAAAApjcmVhdGVkX2F0AAAAAAAGAAAAAAAAAAdjcmVhdG9yAAAAABMAAAAAAAAADGNyZWF0b3JfY2FyZAAAA+gAAAPuAAAAIAAAAAAAAAALZmluaXNoZWRfYXQAAAAD6AAAAAYAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAAAAAAFaW5kZXgAAAAAAAAKAAAAAAAAAAhvcHBvbmVudAAAA+gAAAATAAAAAAAAAA1vcHBvbmVudF9jYXJkAAAAAAAD6AAAA+4AAAAgAAAAAAAAAAZ3aW5uZXIAAAAAA+gAAAAT",
        "AAAAAgAAAAAAAAAAAAAAC1N0b3JhZ2VLZXlzAAAAAAcAAAAAAAAAAAAAAAVBZG1pbgAAAAAAAAAAAAAAAAAACEN1cnJlbmN5AAAAAAAAAAAAAAADRmVlAAAAAAEAAAAAAAAABEdhbWUAAAABAAAD7gAAACAAAAAAAAAAAAAAAAJWawAAAAAAAAAAAAAAAAAFSW5kZXgAAAAAAAAAAAAAAAAAAAdHYW1lSHViAA==",
        "AAAAAAAAAAAAAAAEZ2FtZQAAAAEAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAEAAAPoAAAH0AAAAARHYW1l",
        "AAAAAAAAAAAAAAAEam9pbgAAAAIAAAAAAAAABmNhbGxlcgAAAAAAEwAAAAAAAAACaWQAAAAAA+4AAAAgAAAAAA==",
        "AAAAAAAAAAAAAAAGY3JlYXRlAAAAAAABAAAAAAAAAAdjcmVhdG9yAAAAABMAAAABAAAD7gAAACA=",
        "AAAAAAAAAAAAAAAHdXBncmFkZQAAAAABAAAAAAAAAARoYXNoAAAD7gAAACAAAAAA",
        "AAAAAAAAAAAAAAAIc2V0X2NhcmQAAAADAAAAAAAAAAZjYWxsZXIAAAAAABMAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAAAAAAEY2FyZAAAA+4AAAAgAAAAAA==",
        "AAAAAAAAAAAAAAAKZ3Vlc3NfY2FyZAAAAAAABAAAAAAAAAAGY2FsbGVyAAAAAAATAAAAAAAAAAJpZAAAAAAD7gAAACAAAAAAAAAADHB1YmxpY19ieXRlcwAAAA4AAAAAAAAAC3Byb29mX2J5dGVzAAAAAA4AAAAA",
        "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAUAAAAAAAAACW5ld19hZG1pbgAAAAAAABMAAAAAAAAADG5ld19jdXJyZW5jeQAAABMAAAAAAAAAB25ld19mZWUAAAAACgAAAAAAAAAGbmV3X3ZrAAAAAAAOAAAAAAAAAAxuZXdfZ2FtZV9odWIAAAATAAAAAA==" ]),
      options
    )
  }
  public readonly fromJSON = {
    game: this.txFromJSON<Option<Game>>,
    join: this.txFromJSON<null>,
    create: this.txFromJSON<Buffer>,
    upgrade: this.txFromJSON<null>,
    set_card: this.txFromJSON<null>,
    guess_card: this.txFromJSON<null>
  }
}
