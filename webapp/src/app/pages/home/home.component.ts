import { Component, DestroyRef, inject } from '@angular/core';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { StellarService } from '../../core/services/stellar/stellar.service';
import { StellarWalletsKit } from '@creit-tech/stellar-wallets-kit'
import { debounceTime, Subject, Subscription, switchMap, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GamesStore } from '../../core/services/games/games.store';
import { GamesService } from '../../core/services/games/games.service';
import { Router } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-home',
  imports: [
    CheckboxModule,
    InputTextModule,
    ButtonModule,
    DividerModule,
    ReactiveFormsModule,
  ],
  template: `
    <div class="bg-wrapper opacity-40">
      @for (cardId of cardsIds; track cardId) {
        <div class="bg-image" style="background-image: url('/cards/{{cardId}}.png');"></div>
      }
    </div>

    <section class="flex flex-wrap justify-center items-center p-4">
      <div class="w-full max-w-128 p-4 lg:p-8 bg-surface-900 rounded-2xl flex flex-col gap-8">
        <div class="text-surface-0 text-2xl font-medium leading-tight">Join a game</div>
        <div class="flex flex-col gap-6">
          <div class="flex flex-col gap-2">
            <label for="gameId" class="text-surface-0 font-medium">Game ID</label>
            <input [formControl]="idControl" (keydown.enter)="joinGame$.next()" pInputText id="gameId" type="text" class="w-full rounded-md shadow-sm" />
          </div>
        </div>

        <div class="flex flex-col gap-2">
          <button [disabled]="idControl.invalid"
                  [loading]="gamesStore.joiningGame()"
                  (click)="joinGame$.next()" pButton class="w-full">
            <span pButtonLabel>Join</span>
          </button>
          <p-divider align="center">
            <span class="text-surface-400">or</span>
          </p-divider>
          <button [loading]="gamesStore.creatingGame()"
                  (click)="createGame$.next()" pButton severity="secondary" class="w-full">
            <span pButtonLabel>
              {{ gamesStore.creatingGame() ? 'Creating game...' : 'Create a new game' }}
            </span>
          </button>
        </div>
      </div>
    </section>
  `,
  host: {
    class: 'block pt-16'
  },
  styles: `
    .bg-wrapper {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: -1;
      background-color: #000;
      overflow: hidden;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      padding: 20px;
    }

    .bg-image {
      width: 100%;
      height: 300px;
      background-size: cover;
      background-position: center;
      border-radius: 8px;
    }

    @keyframes floatUp {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-30px); }
    }

    @keyframes floatDown {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(30px); }
    }

    .bg-image:nth-child(even) {
      animation: floatUp 8s ease-in-out infinite;
    }

    .bg-image:nth-child(odd) {
      animation: floatDown 10s ease-in-out infinite;
    }

    .bg-image:nth-child(3n) { animation-delay: -2s; }
    .bg-image:nth-child(4n) { animation-delay: -5s; }
  `,
})
export class HomeComponent {
  router = inject(Router);
  destroyRef = inject(DestroyRef);
  stellarService: StellarService = inject(StellarService);
  gamesStore = inject(GamesStore);
  gamesService = inject(GamesService);
  cardsIds: number[] = new Array(20).fill(null).map((_, i: number): number => i + 1);

  idControl: FormControl<string | null> = new FormControl<string | null>(null, [Validators.required]);

  createGame$: Subject<void> = new Subject<void>();
  joinGame$: Subject<void> = new Subject<void>();
  onCreateGameSubscription: Subscription = this.createGame$.asObservable()
    .pipe(
      debounceTime(80),
      tap((): Promise<void> => this.gamesStore.setState({ creatingGame: true })),
      switchMap(async (): Promise<void> => {
        try {
          const gameId = await this.onCreate();
          this.router.navigate(['/games', gameId.toString('hex')]);
        } catch (e) {
          console.error(e);
        }
      }),
      tap((): Promise<void> => this.gamesStore.setState({ creatingGame: false })),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe();

  onJoinGameSubscription: Subscription = this.joinGame$.asObservable()
    .pipe(
      debounceTime(80),
      tap((): Promise<void> => this.gamesStore.setState({ joiningGame: true })),
      switchMap(async (): Promise<void> => {
        try {
          if (!this.idControl.value) {
            throw new Error("No id has been provided");
          }

          await this.onJoin(this.idControl.value);
          this.router.navigate(['/games', this.idControl.value]);
        } catch (e) {
          console.error(e);
        }
      }),
      tap((): Promise<void> => this.gamesStore.setState({ joiningGame: false })),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe();

  async checkAndAuthenticated(): Promise<string> {
    if (!this.stellarService.selectedAccount()) {
      const { address } = await StellarWalletsKit.authModal();
      return address;
    }

    return this.stellarService.selectedAccount()!;
  }

  async onJoin(id: string): Promise<void> {
    const creator: string = await this.checkAndAuthenticated();
    await this.gamesService.joinGame(creator, id);
  }

  async onCreate(): Promise<Buffer<ArrayBufferLike>> {
    const creator: string = await this.checkAndAuthenticated();
    return this.gamesService.createGame(creator);
  }
}
