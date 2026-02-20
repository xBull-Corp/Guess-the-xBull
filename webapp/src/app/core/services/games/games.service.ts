import { inject, Injectable } from '@angular/core';
import { Address, nativeToScVal } from '@stellar/stellar-sdk'
import { StellarService } from '../stellar/stellar.service';
import { Buffer } from 'buffer'
import { IGameModel } from './game.model';
import { GamesStore } from './games.store';
import { crypto } from '@std/crypto';
import { concat } from '@std/bytes';
import { ZkService } from '../zk/zk.service';

@Injectable({
  providedIn: 'root',
})
export class GamesService {
  stellarService: StellarService = inject(StellarService);
  zkService: ZkService = inject(ZkService);
  gamesStore = inject(GamesStore);

  async createGame(creator: string) {
    const assembled = await this.stellarService.client.create({creator}, { fee: '10000000' });
    const signed = await this.stellarService.sign(assembled.built!);
    const { hash, status } = await this.stellarService.rpc.sendTransaction(signed);

    if (status === 'ERROR' || status === 'TRY_AGAIN_LATER') {
      throw new Error("Transaction rejected by the network")
    }

    await this.stellarService.rpc.pollTransaction(hash, { attempts: 15 });
    const res = await this.stellarService.rpc.getTransaction(hash);

    if (res.status === 'FAILED' || res.status === 'NOT_FOUND') {
      throw new Error("Transaction rejected by the network");
    }

    return res.returnValue!.bytes();
  }

  async joinGame(opponent: string, id: string): Promise<void> {
    const assembled = await this.stellarService.client.join({
      caller: opponent,
      id: Buffer.from(id, 'hex')
    }, { fee: '10000000' });
    await this.stellarService.signAndSubmit(assembled.built!);
  }

  async pickCard(caller: string, gameId: string, cardNumber: number|string): Promise<void> {
    const cardHash: ArrayBuffer = await this.generateCardHash({ ownerAddress: caller, cardNumber });
    const cardRecord: ArrayBufferLike = await this.generateCardRecord({ gameId, cardHash });
    const assembled = await this.stellarService.client.set_card({
      caller,
      id: Buffer.from(gameId, 'hex'),
      card: Buffer.from(cardRecord)
    }, { fee: '10000000' });
    await this.stellarService.signAndSubmit(assembled.built!);
  }

  async guessCard(caller: string, ownerAddress: string, gameId: string, cardNumber: number|string): Promise<void> {
    if (!this.zkService.noir || !this.zkService.backend) {
      throw new Error(`We couldn't generate the ZK proof, please contact support`);
    }

    const cardHash: ArrayBuffer = await this.generateCardHash({ ownerAddress, cardNumber });
    const cardRecord: ArrayBufferLike = await this.generateCardRecord({ gameId, cardHash });

    const { witness } = await this.zkService.noir.execute({
      answer_hash: [...new Uint8Array(cardRecord)],
      guess_hash: [...new Uint8Array(cardHash)],
      salt: [...new Uint8Array(Buffer.from(gameId, 'hex'))],
    });

    const { proof, publicInputs } = await this.zkService.backend.generateProof(witness, { keccak: true });

    const assembled = await this.stellarService.client.guess_card({
      caller,
      id: Buffer.from(gameId, 'hex'),
      public_bytes: Buffer.from(
        concat(publicInputs.map((publicInput: string): Uint8Array<ArrayBuffer> => new Uint8Array(Buffer.from(publicInput.slice(2), 'hex'))))
      ),
      proof_bytes: Buffer.from(proof),
    }, { fee: '10000000' });

    await this.stellarService.signAndSubmit(assembled.built!);
  }

  async fetchGame(gameId: string): Promise<void> {
    const { result } = await this.stellarService.client.game({id: Buffer.from(gameId, 'hex')});
    if (!result) {
      throw new Error(`Game with id ${gameId} does not exist`);
    }
    const game: IGameModel = {
      id: result.id.toString("hex"),
      creator: result.creator,
      created_at: new Date(parseInt(result.created_at.toString())).toISOString(),
      creator_card: result.creator_card?.toString('hex'),
      opponent: result.opponent,
      opponent_card: result.opponent_card?.toString('hex'),
      winner: result.winner,
      finished_at: !!result.finished_at ? new Date(parseInt(result.finished_at.toString())).toISOString() : undefined,
    };
    await this.gamesStore.addGames([game]);
  }

  async generateCardHash(params: {
    ownerAddress: string;
    cardNumber: number|string;
  }): Promise<ArrayBuffer> {
    const ownerAddressHash: ArrayBuffer = await crypto.subtle.digest(
      "KECCAK-256",
      new Uint8Array(new Address(params.ownerAddress).toScVal().toXDR()),
    );

    const cardNumberHash: ArrayBuffer = await crypto.subtle.digest(
      "KECCAK-256",
      new Uint8Array(Number(params.cardNumber)),
    );

    return crypto.subtle.digest(
      "KECCAK-256",
      new Uint8Array(
        concat([
          new Uint8Array(cardNumberHash),
          new Uint8Array(ownerAddressHash)
        ])
      ),
    );
  }

  async generateCardRecord(params: {
    cardHash: ArrayBuffer;
    gameId: string;
  }): Promise<ArrayBufferLike> {
    const gameIdHash: Buffer = Buffer.from(params.gameId, 'hex');

    const playerCardInput: Uint8Array = concat([
      new Uint8Array(params.cardHash),
      new Uint8Array(gameIdHash),
    ]);

    return crypto.subtle.digest("KECCAK-256", new Uint8Array(playerCardInput));
  }
}
