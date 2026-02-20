import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { StellarWalletsKit } from '@creit-tech/stellar-wallets-kit/sdk';
import { KitEventStateUpdated, KitEventType, SwkAppDarkTheme } from '@creit-tech/stellar-wallets-kit/types';
import { defaultModules } from '@creit-tech/stellar-wallets-kit/modules/utils';
import { TrezorModule } from '@creit-tech/stellar-wallets-kit/modules/trezor';
import { LedgerModule } from '@creit-tech/stellar-wallets-kit/modules/ledger';
import { WalletConnectModule } from '@creit-tech/stellar-wallets-kit/modules/wallet-connect';
import { HotWalletModule } from '@creit-tech/stellar-wallets-kit/modules/hotwallet';
import { ENV } from '../../../../environments/environment';
import { Client } from './contract.bindings';
import { rpc, Transaction } from '@stellar/stellar-sdk';

@Injectable({
  providedIn: 'root',
})
export class StellarService {
  env = inject(ENV);
  selectedAccount: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  get rpc(): rpc.Server {
    return new rpc.Server(this.env.rpcUrl, {
      allowHttp: !this.env.rpcUrl.includes("https://"),
    });
  }

  get client(): Client {
    const account: string | undefined = this.selectedAccount();
    return new Client({
      allowHttp: !this.env.rpcUrl.includes("https://"),
      rpcUrl: this.env.rpcUrl,
      publicKey: account,
      contractId: this.env.contractId,
      networkPassphrase: this.env.network
    });
  }

  initKit(): void {
    StellarWalletsKit.init({
      modules: [
        ...defaultModules(),
        new LedgerModule(),
        new TrezorModule({
          appName: "xBull Vaults",
          email: "",
          appUrl: "https://vaults.xbull.io",
        }),
        new WalletConnectModule({
          projectId: "dfc3af602c500ea8bd35a9dc3db1ebee",
          metadata: {
            name: "Guess the xBull",
            url: "https://guess-the-xbull.xbull.io/",
            description: "Guess the xBull your opponent picked and win the game!",
            icons: ["https://stellar.xbull.io/brand/logo.png"],
          },
        }),
        new HotWalletModule(),
      ],
      network: this.env.network,
      theme: SwkAppDarkTheme,
    });

    StellarWalletsKit.on(KitEventType.STATE_UPDATED, (ev: KitEventStateUpdated) => {
      this.selectedAccount.set(ev.payload.address);
    });
  }

  async sign(tx: string | Transaction): Promise<Transaction> {
    const { signedTxXdr } = await StellarWalletsKit.signTransaction(
      typeof tx === 'string'
        ? tx
        : tx.toXDR(),
      {
        address: this.selectedAccount(),
        networkPassphrase: this.env.network,
      }
    );
    return new Transaction(signedTxXdr, this.env.network);
  }

  async signAndSubmit(tx: Transaction): Promise<void> {
    const signed = await this.sign(tx);
    const { hash, status, errorResult, diagnosticEvents } = await this.rpc.sendTransaction(signed);

    if (status === 'ERROR' || status === 'TRY_AGAIN_LATER') {
      throw new Error("Transaction rejected by the network")
    }

    await this.rpc.pollTransaction(hash, { attempts: 15 });
    const res = await this.rpc.getTransaction(hash);

    if (res.status === 'FAILED' || res.status === 'NOT_FOUND') {
      throw new Error("Transaction rejected by the network");
    }
  }
}
