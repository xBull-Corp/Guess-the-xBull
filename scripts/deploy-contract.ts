import {
  Address,
  Asset,
  hash,
  Keypair,
  nativeToScVal,
  Networks,
  Operation,
  rpc,
  StrKey,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { Buffer } from "node:buffer";

const kp: Keypair = Keypair.fromSecret(Deno.env.get("DEPLOYER_PK")!);
const salt: string = Deno.env.get("DEPLOYER_SALT")!;
const server: rpc.Server = new rpc.Server(Deno.env.get("RPC_URL")!, {
  allowHttp: true,
});
const network: Networks = Deno.env.get("NETWORK_PASSPHRASE")! as Networks;
const gameHub: string = Deno.env.get("GAME_HUB_ADDRESS")!;

const wasm: Buffer = Buffer.from(Deno.readFileSync(
  "../soroban/target/wasm32v1-none/release/lobby.wasm",
));
const wasmHash = hash(wasm);

const vk_raw: Buffer = Buffer.from(Deno.readFileSync("../circuit/target/vk"));

function generatePreimage(params: {
  deployer: xdr.ScAddress;
  salt: Uint8Array;
  network: Networks;
}): xdr.HashIdPreimage {
  return xdr.HashIdPreimage
    .envelopeTypeContractId(
      new xdr.HashIdPreimageContractId({
        networkId: hash(new TextEncoder().encode(params.network) as any),
        contractIdPreimage: xdr.ContractIdPreimage
          .contractIdPreimageFromAddress(
            new xdr.ContractIdPreimageFromAddress({
              address: params.deployer,
              salt: params.salt as any,
            }),
          ),
      }),
    );
}

const hashIdPreimage: xdr.HashIdPreimage = generatePreimage({
  deployer: new Address(kp.publicKey()).toScAddress(),
  network,
  salt: Buffer.from(salt, "hex"),
});

const contractId: string = StrKey.encodeContract(hash(hashIdPreimage.toXDR()));

console.log("Contract ID will be:", contractId);

const account = await server.getAccount(kp.publicKey());

console.log("Deploying the WASM");
const installWasmTx = new TransactionBuilder(account, {
  fee: "10000000",
  networkPassphrase: network,
  minAccountSequence: "0",
})
  .setTimeout(0)
  .addOperation(Operation.invokeHostFunction({
    func: xdr.HostFunction.hostFunctionTypeUploadContractWasm(wasm),
  }))
  .build();

const preparedInstallWasmTx = await server.prepareTransaction(installWasmTx);

preparedInstallWasmTx.sign(kp);

const result1 = await server.sendTransaction(preparedInstallWasmTx);
await server.pollTransaction(result1.hash, { attempts: 15 });
console.log("WASM deployed");

account.incrementSequenceNumber();
account.incrementSequenceNumber();
account.incrementSequenceNumber();

console.log("Deploying the contract");
const deployContractTx = new TransactionBuilder(account, {
  fee: "10000000",
  networkPassphrase: network,
  minAccountSequence: "0",
})
  .setTimeout(0)
  .addOperation(Operation.invokeHostFunction({
    func: xdr.HostFunction.hostFunctionTypeCreateContractV2(
      new xdr.CreateContractArgsV2({
        executable: xdr.ContractExecutable.contractExecutableWasm(wasmHash),
        contractIdPreimage: xdr.ContractIdPreimage
          .contractIdPreimageFromAddress(
            new xdr.ContractIdPreimageFromAddress({
              address: new Address(account.accountId()).toScAddress(),
              salt: Buffer.from(salt, "hex"),
            }),
          ),
        constructorArgs: [
          // new_admin: Address,
          new Address(account.accountId()).toScVal(),
          // new_currency: Address,
          new Address(Asset.native().contractId(network)).toScVal(),
          // new_fee: u128,
          nativeToScVal(5_0000000, { type: "u128" }),
          // new_vk: Bytes
          xdr.ScVal.scvBytes(vk_raw),
          // new_game_hub: Address
          new Address(gameHub).toScVal(),
        ],
      }),
    ),
  }))
  .build();

const preparedDeployContractTx = await server.prepareTransaction(
  deployContractTx,
);

preparedDeployContractTx.sign(kp);

const result2 = await server.sendTransaction(preparedDeployContractTx);
await server.pollTransaction(result2.hash, { attempts: 15 });
console.log("Contract deployed.");

Deno.exit(0);
