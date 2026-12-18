export async function hashPassword(password: string, salt: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('insecure-context');
  const bytes = await subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
  return toHex(new Uint8Array(bytes));
}

export function randomToken(bytes = 16): string {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return toHex(buf);
}

const toHex = (buf: Uint8Array) => Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
