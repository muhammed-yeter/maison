export type SizeSystem = 'letter' | 'waist';

export interface Preferences {
  newsletter: boolean;
  sizes: Partial<Record<SizeSystem, string>>;
}

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  created_at: string;
  role?: 'customer' | 'admin';
  preferences: Preferences;
}

export const DEFAULT_PREFERENCES: Preferences = { newsletter: false, sizes: {} };

export interface Session {
  user_id: number;
  token: string;
  expires_at: string;
}

export interface AuthResult {
  user: User;
  token: string;
  expires_at: string;
}

export type ProfileUpdate = Pick<User, 'first_name' | 'last_name' | 'phone'>;

export interface SignInRequest { email: string; password: string; remember: boolean }
export interface RegisterRequest { first_name: string; last_name: string; email: string; password: string; newsletter: boolean }
