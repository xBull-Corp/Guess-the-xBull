import { AfterViewInit, Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header.component';
import { isPlatformBrowser } from '@angular/common';
import { StellarService } from './core/services/stellar/stellar.service';
import { ZkService } from './core/services/zk/zk.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent],
  template: `
    <app-header></app-header>
    <router-outlet />
  `,
  host: {
    class: "block dark min-h-dvh",
  },
  styles: [],
})
export class App implements AfterViewInit {
  platform = inject(PLATFORM_ID);
  stellarService = inject(StellarService);
  zkService = inject(ZkService);

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platform)) {
      this.stellarService.initKit();
      this.zkService.init();
    }
  }
}
