import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  PLATFORM_ID,
  signal,
  viewChild
} from '@angular/core';
import { RouterLink } from "@angular/router";
import { provideIcons } from "@ng-icons/core";
import { lucideArrowLeft, lucideMenu, lucideUser } from "@ng-icons/lucide";
import { Avatar } from 'primeng/avatar';
import { isPlatformBrowser } from '@angular/common';
import { StellarWalletsKit } from '@creit-tech/stellar-wallets-kit/sdk';
import { ButtonMode } from '@creit-tech/stellar-wallets-kit/components';

@Component({
  selector: "app-header",
  imports: [ RouterLink, Avatar ],
  template: `
    <div routerLink="/" class="flex justify-start items-center cursor-pointer">
      <p-avatar image="https://stellar.xbull.io/brand/logo.png" class="mr-2 w-10 h-10" shape="circle" />

      <div class="flex flex-col justify-center leading-4">
        <h2 class="font-semibold text-surface-0">
          Guess the xBull
        </h2>
        <small class="text-surface-400">
          A Stellar ZK game
        </small>
      </div>
    </div>

    <div #headerButton class="flex justify-end gap-4 pr-4 py-2">
    </div>

    <div class="absolute bottom-0 left-0 w-full light-line bg-accent"></div>
  `,
  host: {
    class: "bg-surface-950",
  },
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 900;
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: space-between;
      padding: 0.25rem 0.25rem 0.25rem;
      min-height: 3.5rem;
    }

    .light-line {
      border-radius: 100%;
      filter: blur(0px);
      flex: none;
      height: 2px;
      mix-blend-mode: lighten;
    }
  `,
  viewProviders: [provideIcons({ lucideUser, lucideMenu, lucideArrowLeft })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent implements AfterViewInit {
  platform = inject(PLATFORM_ID);
  headerButton = viewChild<ElementRef<HTMLDivElement>>("headerButton");

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platform)) {
      const nativeElement: HTMLDivElement | undefined = this.headerButton()?.nativeElement;
      if (nativeElement)
        StellarWalletsKit.createButton(nativeElement, {
          mode: ButtonMode.free,
          classes: "p-ripple p-button p-button-fluid p-button-rounded p-button-sm p-component text-xs font-semibold",
        });
    }
  }
}
