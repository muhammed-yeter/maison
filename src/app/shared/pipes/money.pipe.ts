import { Pipe, PipeTransform, inject } from '@angular/core';
import { SettingsService } from '../services/settings/settings.service';

const formatters = new Map<string, { exact: Intl.NumberFormat; whole: Intl.NumberFormat }>();

export function formatMoney(value: number, currency: string): string {
  let f = formatters.get(currency);
  if (!f) {
    f = {
      exact: new Intl.NumberFormat('en-US', { style: 'currency', currency }),
      whole: new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }),
    };
    formatters.set(currency, f);
  }
  return Number.isInteger(value) ? f.whole.format(value) : f.exact.format(value);
}

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  private readonly store = inject(SettingsService);

  transform(value: number | null | undefined, currency?: string | null): string {
    if (value == null) return '';
    return formatMoney(value, currency || this.store.settings().currency);
  }
}
