import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RevealDirective, RevealService } from './reveal.directive';

class FakeObserver {
  static last?: FakeObserver;
  readonly observed = new Set<Element>();
  constructor(readonly callback: IntersectionObserverCallback) { FakeObserver.last = this; }
  observe(el: Element) { this.observed.add(el); }
  unobserve(el: Element) { this.observed.delete(el); }
  disconnect() { this.observed.clear(); }
  enter(els: Element[]) {
    const entries = els.map((target, i) => ({
      target, isIntersecting: true,
      boundingClientRect: { top: 100, left: i * 10 } as DOMRectReadOnly,
    })) as unknown as IntersectionObserverEntry[];
    this.callback(entries, this as unknown as IntersectionObserver);
  }
}

@Component({
  imports: [RevealDirective],
  template: `<h2 reveal>Title</h2><p reveal="fade">One</p><p reveal [revealOffset]="100">Two</p>`,
})
class Host {}

describe('Reveal', () => {
  const realObserver = globalThis.IntersectionObserver;
  const realMatchMedia = globalThis.matchMedia;

  function setup(reduceMotion: boolean) {
    globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
    globalThis.matchMedia = ((q: string) => ({ matches: reduceMotion && q.includes('reduce') })) as unknown as typeof matchMedia;
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return Array.from(fixture.nativeElement.querySelectorAll('[reveal]')) as HTMLElement[];
  }

  afterEach(() => {
    globalThis.IntersectionObserver = realObserver;
    globalThis.matchMedia = realMatchMedia;
  });

  it('hides elements until they scroll into view, then staggers them once', () => {
    const els = setup(false);
    expect(TestBed.inject(RevealService).enabled).toBeTrue();
    expect(els.every((el) => el.classList.contains('reveal'))).toBeTrue();
    expect(els[1].dataset['reveal']).toBe('fade');

    FakeObserver.last!.enter(els);
    expect(els.every((el) => el.classList.contains('is-revealed'))).toBeTrue();
    expect(els.map((el) => el.style.getPropertyValue('--reveal-delay'))).toEqual(['0ms', '75ms', '250ms']);
    expect(FakeObserver.last!.observed.size).toBe(0);
  });

  it('never hides anything when the visitor prefers reduced motion', () => {
    const els = setup(true);
    expect(TestBed.inject(RevealService).enabled).toBeFalse();
    expect(els.some((el) => el.classList.contains('reveal'))).toBeFalse();
  });
});
