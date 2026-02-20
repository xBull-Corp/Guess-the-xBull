import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { providePrimeNG } from 'primeng/config';
import Aura from "@primeuix/themes/aura";
import { ENV, environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: ENV,
      useValue: environment,
    },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideClientHydration(withEventReplay()),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          cssLayer: {
            name: "primeng",
            order: "base, primeng, theme",
          },
        },
      },
    }),
  ]
};
