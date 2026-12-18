import { StoreSettings } from '../models';

export const STORE_SETTINGS_FALLBACK: StoreSettings = {
  store_name: 'MAISON',
  currency: 'USD',
  free_shipping_from: 150,
  shipping: { standard: 8, express: 18 },
  returns_days: 30,
  low_stock_at: 3,
};
