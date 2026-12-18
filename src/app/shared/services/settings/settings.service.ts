import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, DeliveryMethod, StoreSettings } from '../../../core/models';
import { STORE_SETTINGS_FALLBACK } from '../../../core/data/store-settings';

const isMoney = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;

export function isStoreSettings(v: unknown): v is StoreSettings {
  const s = v as StoreSettings | null;
  return !!s
    && typeof s.store_name === 'string' && s.store_name.trim() !== ''
    && typeof s.currency === 'string' && /^[A-Z]{3}$/.test(s.currency)
    && isMoney(s.free_shipping_from)
    && !!s.shipping && isMoney(s.shipping.standard) && isMoney(s.shipping.express)
    && Number.isInteger(s.returns_days) && s.returns_days >= 0;
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
    getSettingsUrl = environment.get_settings_url;

  private readonly http = inject(HttpClient);

  readonly settings = signal<StoreSettings>(STORE_SETTINGS_FALLBACK);
  readonly source = signal<'api' | 'fallback'>('fallback');

  async load(): Promise<void> {
    const res = await firstValueFrom(this.http.get<ApiResponse<StoreSettings>>(this.getSettingsUrl));
    if (isStoreSettings(res.data)) {
      this.settings.set(res.data);
      this.source.set('api');
    } else {
      console.warn('[SettingsService] Settings API unavailable, using the built-in store settings.', res.message);
      this.settings.set(STORE_SETTINGS_FALLBACK);
      this.source.set('fallback');
    }
  }

  shippingFor(subtotal: number, method: DeliveryMethod): number {
    const s = this.settings();
    if (method === 'express') return s.shipping.express;
    return subtotal >= s.free_shipping_from ? 0 : s.shipping.standard;
  }
}
