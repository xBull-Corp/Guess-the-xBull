import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    pathMatch: 'full',
    path: '',
    loadComponent: () => import("./pages/home/home.component")
      .then(c => c.HomeComponent),
  },
  {
    path: 'games/:gameId',
    loadComponent: () => import('./pages/game/game.component')
      .then(c => c.GameComponent)
  },
  {
    path: '**',
    redirectTo: '/'
  }
];
