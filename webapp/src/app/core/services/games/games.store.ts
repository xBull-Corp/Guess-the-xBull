import { computed, type Signal } from "@angular/core";
import { withDevtools, withIndexedDB, withReset, withStorageSync } from "@angular-architects/ngrx-toolkit";
import { patchState, signalStore, type, withHooks, withMethods, withState } from "@ngrx/signals";
import { entityConfig, upsertEntities, withEntities } from "@ngrx/signals/entities";
import type { IGameModel } from "./game.model";

export type IGamesState = {
  creatingGame: boolean;
  joiningGame: boolean;
  settingCard: boolean;
  guessingCard: boolean;
};

export const gamesConfig = entityConfig({
  entity: type<IGameModel>(),
  collection: "games",
  selectId: (entity) => entity.id,
});

export const GamesStore = signalStore(
  { providedIn: "root" },
  withDevtools("Guess_the_xBull"),
  withState<IGamesState>({
    creatingGame: false,
    joiningGame: false,
    settingCard: false,
    guessingCard: false,
  }),
  withEntities(gamesConfig),
  withReset(),
  withStorageSync(
    {
      key: "@Guess_the_xBull/Games",
      select: ({ gamesIds, gamesEntityMap }) => ({
        gamesIds,
        gamesEntityMap,
      }),
      autoSync: false,
    },
    withIndexedDB(),
  ),
  withHooks((store) => ({
    onInit: async (): Promise<void> => {
      await store.readFromStorage();
    },
  })),
  withMethods((store) => ({
    async setState(state: Partial<IGamesState>) {
      await store.whenSynced();
      patchState(store, state);
      await store.writeToStorage();
    },
    getGameById(id: IGameModel["id"]): Signal<IGameModel | undefined> {
      return computed(() => store.gamesEntityMap()[id]);
    },
    async addGames(games: IGameModel[]) {
      await store.whenSynced();
      patchState(store, upsertEntities(games, gamesConfig));
      await store.writeToStorage();
    },
  })),
);
