import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { seedCatalog, testProviders } from './testing/test-providers';

describe('App shell', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes), ...testProviders()],
    }).compileComponents();
    seedCatalog();
  });

  it('renders the header, main area and footer', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hdr__logo')?.textContent?.trim()).toBe('MAISON');
    expect(el.querySelector('main#main')).toBeTruthy();
    expect(el.querySelector('footer.ftr')).toBeTruthy();
  });

  it('lists the main navigation links', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const labels = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.hdr__nav .hdr__link')).map(a => a.textContent?.trim());
    expect(labels).toEqual(['Shop', 'Collections', 'Our story', 'Size guide', 'Help']);
  });
});
