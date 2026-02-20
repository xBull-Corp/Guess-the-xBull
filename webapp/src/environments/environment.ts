import { InjectionToken } from "@angular/core";
import { Networks } from "@stellar/stellar-sdk";

export const ENV = new InjectionToken<IEnvironment>("PROD_ENVIRONMENT");

export type IEnvironment = typeof environment;

export const environment = {
  contractId: 'CDKRTYQQQORGL5MFLNONSWNXOVXY26WLEI5XA5SP6BSUHULX2GF3L43R',
  network: Networks.TESTNET,
  rpcUrl: "https://soroban-testnet.stellar.org",
};
