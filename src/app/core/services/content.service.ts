import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, HomeBanner, InfoPageContent, InfoPageKey, ShopContent, SizeTableContent, SizeTableKey } from '../models';
import { SHOP_CONTENT_FALLBACK } from '../data/content';
import { SITE } from '../data/site';
import { SettingsService } from '../../shared/services/settings/settings.service';
import { formatMoney } from '../../shared/pipes/money.pipe';

const isText = (v: unknown): v is string => typeof v === 'string';
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);

function isPage(v: unknown): v is InfoPageContent {
  const p = v as InfoPageContent | null;
  return !!p && isText(p.title) && p.title.trim() !== '' && isText(p.eyebrow) && isText(p.intro)
    && Array.isArray(p.sections)
    && p.sections.every(s => !!s && isText(s.heading) && (s.body === undefined || isTextList(s.body)) && (s.list === undefined || isTextList(s.list)));
}

function isTable(v: unknown): v is SizeTableContent {
  const t = v as SizeTableContent | null;
  return !!t && isText(t.key) && isText(t.title) && isTextList(t.headers) && t.headers.length > 0
    && Array.isArray(t.rows) && t.rows.every(r => isTextList(r) && r.length === t.headers.length);
}

function isBanner(v: unknown): v is HomeBanner {
  const b = v as HomeBanner | null;
  return !!b && typeof b.is_active === 'boolean' && (b.collection_id === null || Number.isInteger(b.collection_id));
}

@Injectable({ providedIn: 'root' })
export class ContentService {
    getContentUrl = environment.get_content_url;

  private readonly http = inject(HttpClient);
  private readonly store = inject(SettingsService);

  private readonly content = signal<ShopContent>(SHOP_CONTENT_FALLBACK);

  async load(): Promise<void> {
    const res = await firstValueFrom(this.http.get<ApiResponse<ShopContent>>(this.getContentUrl));
    const d = res.data;
    if (!d || typeof d !== 'object') {
      console.warn('[ContentService] Content API unavailable, using the built-in pages.', res.message);
      return;
    }
    const fallback = SHOP_CONTENT_FALLBACK;
    const pages: ShopContent['pages'] = { ...fallback.pages };
    for (const [key, page] of Object.entries(d.pages ?? {})) {
      if (key in fallback.pages && isPage(page)) pages[key as InfoPageKey] = page;
    }
    const tables = fallback.size_guide.map(t => d.size_guide?.find(x => x?.key === t.key && isTable(x)) ?? t);
    const home = {
      hero: isBanner(d.home?.hero) ? d.home.hero : fallback.home.hero,
      feature: isBanner(d.home?.feature) ? d.home.feature : fallback.home.feature,
    };
    this.content.set({ pages, size_guide: tables, home });
  }

  fill(text: string): string {
    const s = this.store.settings();
    const money = (n: number) => formatMoney(n, s.currency);
    const words: Record<string, string> = {
      store_name: s.store_name,
      free_shipping_from: money(s.free_shipping_from),
      standard_delivery: money(s.shipping.standard),
      express_delivery: money(s.shipping.express),
      returns_days: String(s.returns_days),
      support_email: SITE.support_email,
    };
    return text.replace(/\{(\w+)\}/g, (all, key: string) => words[key] ?? all);
  }

  readonly pages = computed(() => {
    const out: Partial<Record<InfoPageKey, InfoPageContent>> = {};
    for (const [key, p] of Object.entries(this.content().pages) as [InfoPageKey, InfoPageContent][]) {
      out[key] = {
        ...p,
        eyebrow: this.fill(p.eyebrow), title: this.fill(p.title), intro: this.fill(p.intro),
        sections: p.sections.map(s => ({
          heading: this.fill(s.heading),
          ...(s.body ? { body: s.body.map(b => this.fill(b)) } : {}),
          ...(s.list ? { list: s.list.map(b => this.fill(b)) } : {}),
        })),
      };
    }
    return out;
  });

  page(key: string): InfoPageContent {
    const pages = this.pages();
    return pages[key as InfoPageKey] ?? pages.about!;
  }

  readonly sizeTables = computed(() => this.content().size_guide);

  sizeTable(key: SizeTableKey): SizeTableContent {
    return this.sizeTables().find(t => t.key === key)!;
  }

  readonly hero = computed(() => this.content().home.hero!);

  readonly feature = computed(() => this.content().home.feature!);
}
