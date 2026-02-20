import { AfterViewInit, DestroyRef, Directive, ElementRef, inject, input, InputSignal, NgZone } from '@angular/core';
import { fromEvent, switchMap, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Directive({
  selector: '[appClipboard]',
})
export class ClipboardDirective implements AfterViewInit {
  destroyRef = inject(DestroyRef);
  elementRef = inject(ElementRef<HTMLElement>)
  copy: InputSignal<string> = input('');

  ngAfterViewInit(): void {
    fromEvent(this.elementRef.nativeElement, 'click')
      .pipe(
        tap(() => console.log("Copied to clipboard:", this.copy())),
        switchMap(() => navigator.clipboard.writeText(this.copy())),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe()
  }
}
