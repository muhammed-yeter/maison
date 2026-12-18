export interface Address {
  id: number;
  label: string;
  first_name: string;
  last_name: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  country: string;
  is_default: boolean;
}

export type AddressInput = Omit<Address, 'id' | 'is_default'> & { is_default?: boolean };

export const COUNTRIES = ['Türkiye', 'United Kingdom', 'United States', 'Germany', 'France', 'Netherlands', 'Italy', 'Spain', 'Canada'];
