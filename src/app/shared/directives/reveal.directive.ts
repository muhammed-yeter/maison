import { Directive, ElementRef, Injectable, OnDestroy, OnInit, PLATFORM_ID, inject, input } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class RevealService {
  readonly enabled: boolean;
  static readonly STEP_MS = 75;
  static readonly MAX_STEPS = 7;

  private readonly observer?: IntersectionObserver;

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    const reduce = browser && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.enabled = browser && typeof IntersectionObserver === 'function' && !reduce;
    if (this.enabled) {
      this.observer = new IntersectionObserver((entries) => this.reveal(entries), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    }
  }

  observe(el: HTMLElement): void { this.observer?.observe(el); }
  unobserve(el: HTMLElement): void { this.observer?.unobserve(el); }

  private reveal(entries: IntersectionObserverEntry[]): void {
    const wave = entries
      .filter((e) => e.isIntersecting)
      .sort((a, b) =>
        Math.round(a.boundingClientRect.top) - Math.round(b.boundingClientRect.top) ||
        a.boundingClientRect.left - b.boundingClientRect.left);

    wave.forEach((entry, i) => {
      const el = entry.target as HTMLElement;
      this.observer?.unobserve(el);
      const offset = Number(el.dataset['revealOffset'] ?? 0) || 0;
      el.style.setProperty('--reveal-delay', `${offset + Math.min(i, RevealService.MAX_STEPS) * RevealService.STEP_MS}ms`);
      el.classList.add('is-revealed');
    });
  }
}

@Directive({
  selector: '[reveal]',
  host: {
    '[class.reveal]': 'enabled',
    '[attr.data-reveal]': 'reveal() || null',
    '[attr.data-reveal-offset]': 'revealOffset() || null',
  },
})
export class RevealDirective implements OnInit, OnDestroy {
  private readonly service = inject(RevealService);
  private readonly el: HTMLElement = inject(ElementRef).nativeElement;

  readonly reveal = input<'' | 'up' | 'fade' | 'settle'>('');
  readonly revealOffset = input(0);
  protected readonly enabled = this.service.enabled;

  ngOnInit(): void { this.service.observe(this.el); }
  ngOnDestroy(): void { this.service.unobserve(this.el); }
}
