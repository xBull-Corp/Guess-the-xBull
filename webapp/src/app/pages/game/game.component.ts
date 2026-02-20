import { Component, computed, DestroyRef, inject, input, InputSignal, Signal } from '@angular/core';
import { StellarService } from '../../core/services/stellar/stellar.service';
import { CardModule } from 'primeng/card';
import { SlicePipe } from '@angular/common';
import { ButtonDirective } from 'primeng/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboardCopy } from '@ng-icons/lucide'
import { debounceTime, map, Observable, Subject, Subscription, switchMap, tap, timer } from 'rxjs';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { GamesService } from '../../core/services/games/games.service';
import { GamesStore } from '../../core/services/games/games.store';
import type { IGameModel } from '../../core/services/games/game.model';
import { ClipboardDirective } from '../../shared/directives/clipboard/clipboard.directive';
import { InputText } from 'primeng/inputtext';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Toast } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-game',
  imports: [
    CardModule,
    SlicePipe,
    ButtonDirective,
    NgIcon,
    ClipboardDirective,
    InputText,
    ReactiveFormsModule,
    Toast
  ],
  viewProviders: [provideIcons({ lucideClipboardCopy })],
  providers: [MessageService],
  template: `
    <p-toast />

    <div class="col-span-1 flex flex-col items-center">
      <div class="w-full text-center pt-4 px-4">
        <p-card header="Game {{ gameId() | slice: 0:6 }}...{{ gameId() | slice: -6 }}">
          <p class="m-0">
            Share this ID to someone who wants to join this game
          </p>
          <br>
          <button appClipboard pButton size="small" [copy]="gameId()">
            Copy ID
            <ng-icon [name]="'lucideClipboardCopy'"></ng-icon>
          </button>
        </p-card>
      </div>

      <div class="w-full text-center pt-4 px-4">
        <p-card header="Participants">
          <div class="flex flex-col md:flex-row gap-4 py-4">
            <div class="flex items-start gap-4 flex-1">
              <div class="text-surface-0 font-semibold text-base leading-tight">Creator:</div>
              <div class="text-surface-0 text-base leading-tight">
                @if (game(); as game) {
                  {{ game.creator | slice: 0 : 6 }}...{{ game.creator | slice: -6 }}
                }
              </div>
            </div>
          </div>

          <div class="border-t border-surface-200 dark:border-surface-700"></div>

          <div class="flex flex-col md:flex-row gap-4 py-4">
            <div class="flex items-center gap-4 flex-1">
              <div class="text-surface-0 font-semibold text-base leading-tight">Opponent:</div>
              <div class="text-surface-0 text-base leading-tight">
                @if (game()?.opponent; as opponent) {
                  {{ opponent | slice: 0 : 6 }}...{{ opponent | slice: -6 }}
                } @else {
                  There is no opponent yet.
                }
              </div>
            </div>
          </div>
        </p-card>
      </div>

      <div class="w-full text-center pt-4 px-4">
        <p-card header="Details">
          <div class="flex flex-col md:flex-row gap-4 py-4">
            <div class="flex items-start gap-4 flex-1">
              <div class="text-surface-0 font-semibold text-base leading-tight">Winner:</div>
              <div class="text-surface-0 text-base leading-tight">
                @if (game()?.winner; as winner) {
                  {{ winner | slice: 0 : 6 }}...{{ winner | slice: -6 }}
                } @else {
                  No winner yet.
                }
              </div>
            </div>
          </div>

          <div class="border-t border-surface-200 dark:border-surface-700"></div>

          <div class="flex flex-col md:flex-row gap-4 py-4">
            <div class="flex items-center gap-4 flex-1">
              <div class="text-surface-0 font-semibold text-base leading-tight">Creator ready:</div>
              <div class="text-surface-0 text-base leading-tight">
                {{ !!game()?.creator_card }}
              </div>
            </div>
          </div>

          <div class="border-t border-surface-200 dark:border-surface-700"></div>

          <div class="flex flex-col md:flex-row gap-4 py-4">
            <div class="flex items-center gap-4 flex-1">
              <div class="text-surface-0 font-semibold text-base leading-tight">Opponent ready:</div>
              <div class="text-surface-0 text-base leading-tight">
                {{ !!game()?.opponent_card }}
              </div>
            </div>
          </div>

          <div class="border-t border-surface-200 dark:border-surface-700"></div>
        </p-card>
      </div>

      <div class="w-full text-center pt-8 px-4 flex flex-col gap-4">
        <input [formControl]="idControl" type="number" pInputText placeholder="Write the ID here" pSize="small">

        @if (!game()?.creator_card || !game()?.opponent_card) {
          <button (click)="pickCard$.next()" [loading]="gamesStore.settingCard()" [disabled]="idControl.invalid" pButton size="small">
            Pick your card
          </button>
        } @else {
          <button (click)="guessCard$.next()" [loading]="gamesStore.guessingCard()" [fluid]="true" [disabled]="!game()?.creator_card || !game()?.opponent_card || idControl.invalid" pButton size="small">
            Guess opponent's card
          </button>
        }
      </div>
    </div>

    <div class="col-span-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 grid-rows-5">
      @for (cardId of cardsIds; track cardId) {
        <div (click)="toggleCard(cardId)"
             class="inline-block flip-card relative cursor-pointer translate-y-0 hover:-translate-y-2 transition">
          <div [class.flipped]="hiddenCards.has(cardId)" class="flip-card-inner">
            <div class="flip-card-front">
              <img src="/cards/{{cardId}}.png" alt="Card {{ cardId }}">
            </div>
            <div class="flex items-center justify-center flip-card-back transform-[rotateY(180deg)] bg-surface-950">
              <h1>Hidden</h1>
            </div>
          </div>

          <span
            class="absolute font-semibold left-1/2 bottom-3.5 -translate-x-1/2 bg-surface-50 rounded-t-2xl text-surface-900 py-1 px-4">
            ID: {{ cardId }}
          </span>
        </div>
      }
    </div>
  `,
  host: {
    class: 'grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-0 grid-rows-1 p-4 container mx-auto'
  },
  styles: `
    .flip-card {
      background-color: transparent;
      max-width: 300px;
      height: 300px;
      perspective: 1000px;
      width: 100%;
      justify-self: center;
    }

    .flip-card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      text-align: center;
      transition: transform 0.8s;
      transform-style: preserve-3d;
      transform: rotateY(0deg);
    }

    .flip-card-inner.flipped {
      transform: rotateY(180deg);
    }

    /* Position the front and back side */
    .flip-card-front, .flip-card-back {
      position: absolute;
      width: 100%;
      height: 100%;
      -webkit-backface-visibility: hidden; /* Safari */
      backface-visibility: hidden;
    }
  `,
})
export class GameComponent  {
  destroyRef = inject(DestroyRef);
  gameId: InputSignal<string> = input('cardId');
  messageService = inject(MessageService);

  stellarService: StellarService = inject(StellarService);
  gamesService: GamesService = inject(GamesService);
  gamesStore = inject(GamesStore);
  cardsIds: number[] = new Array(15).fill(null).map((_, i: number): number => i + 1);
  hiddenCards: Set<number> = new Set<number>();

  idControl: FormControl<number|null> = new FormControl<number|null>(null, [Validators.required, Validators.min(1), Validators.max(15)]);

  game: Signal<IGameModel | undefined> = computed((): IGameModel | undefined => this.gamesStore.getGameById(this.gameId())());

  fetchGameSubscription: Subscription = toObservable(this.gameId)
    .pipe(
      switchMap((gameId: string): Observable<string> =>
        timer(0, 5000)
          .pipe(map((): string => gameId))
      ),
      takeUntilDestroyed(this.destroyRef)
    )
    .subscribe((gameId: string): void => {
      this.gamesService.fetchGame(gameId)
        .then()
        .catch(err => {
          console.error(err);
        });
    });

  pickCard$: Subject<void> = new Subject<void>();
  pickCardSubscription: Subscription = this.pickCard$.asObservable()
    .pipe(
      debounceTime(80),
      tap((): Promise<void> => this.gamesStore.setState({ settingCard: true })),
      switchMap(async (): Promise<void> => {
        try {
          await this.pickCard();
          this.messageService.add({ severity: 'success', summary: 'Transaction submitted to the network' });
        } catch (e) {
          console.error(e);
        }
      }),
      tap((): Promise<void> => this.gamesStore.setState({ settingCard: false })),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe();

  guessCard$: Subject<void> = new Subject<void>();
  guessCardSubscription: Subscription = this.guessCard$.asObservable()
    .pipe(
      debounceTime(80),
      tap((): Promise<void> => this.gamesStore.setState({ guessingCard: true })),
      switchMap(async (): Promise<void> => {
        try {
          await this.guessCard();
          this.messageService.add({ severity: 'success', summary: 'Transaction submitted to the network' });
        } catch (e) {
          console.error(e);
        }
      }),
      tap((): Promise<void> => this.gamesStore.setState({ guessingCard: false })),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe();

  toggleCard(id: number): void {
    if (this.hiddenCards.has(id)) {
      this.hiddenCards.delete(id);
    } else {
      this.hiddenCards.add(id);
    }
  }

  async pickCard(): Promise<void> {
    const selectedAccount: string | undefined = this.stellarService.selectedAccount();
    const gameId: string | undefined = this.gameId();
    if (!selectedAccount || !this.idControl.value || !gameId) return;
    await this.gamesService.pickCard(selectedAccount, gameId, this.idControl.value);
  }

  async guessCard(): Promise<void> {
    const selectedAccount: string | undefined = this.stellarService.selectedAccount();
    const gameId: string | undefined = this.gameId();
    const game: IGameModel | undefined = this.game();
    if (!selectedAccount || !this.idControl.value || !gameId || !game) return;

    const ownerAccount: string = game.creator === selectedAccount
      ? game.opponent!
      : selectedAccount;

    await this.gamesService.guessCard(selectedAccount, ownerAccount, gameId, this.idControl.value);
  }
}
