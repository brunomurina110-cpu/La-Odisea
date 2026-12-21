/**
 * Hash determinístico ligero para PINs de 4 dígitos (compatible síncrono y asíncrono
 * tanto en navegador como en entorno de tests sin requerir backend).
 * En producción con Supabase Auth/RPC se puede migrar a bcrypt/pgcrypto en servidor.
 */
export function hashPin(pin: string): string {
  const normalized = pin.trim();
  const salted = `LA_ODISEA_V1::${normalized}::EGEO`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;

  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const combined = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return `pin_${combined.toString(16).padStart(14, '0')}`;
}

export function verifyPin(pin: string, expectedHash: string): boolean {
  return hashPin(pin) === expectedHash;
}
