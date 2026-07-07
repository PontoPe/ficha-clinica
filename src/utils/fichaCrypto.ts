// ── Criptografia da ficha exportada (AES-256-GCM + PBKDF2) ────────────────────
// Tudo roda no navegador via Web Crypto (SubtleCrypto). A chave é derivada de um
// PIN escolhido pelo usuário — o arquivo .json fica ilegível sem o PIN.

const KDF_ITERATIONS = 210_000;   // PBKDF2 — custo alto contra força bruta offline
const SALT_BYTES = 16;
const IV_BYTES = 12;              // padrão para AES-GCM

export interface EncryptedPayload {
  _type: 'ficha-clinica';
  _version: 1;
  encrypted: true;
  savedAt: string;
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string };
  iv: string;
  ciphertext: string;
}

// ── base64 <-> bytes ──────────────────────────────────────────────────────────
function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ── Derivação de chave a partir do PIN ────────────────────────────────────────
async function deriveKey(pin: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Criptografa um objeto qualquer com o PIN e devolve o envelope serializável. */
export async function encryptFicha(data: unknown, pin: string): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv   = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key  = await deriveKey(pin, salt, KDF_ITERATIONS);
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

  return {
    _type: 'ficha-clinica',
    _version: 1,
    encrypted: true,
    savedAt: new Date().toISOString(),
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: KDF_ITERATIONS, salt: bytesToB64(salt) },
    iv: bytesToB64(iv),
    ciphertext: bytesToB64(new Uint8Array(cipher)),
  };
}

/** Descriptografa o envelope com o PIN. Lança erro se o PIN estiver errado. */
export async function decryptFicha(payload: EncryptedPayload, pin: string): Promise<unknown> {
  const salt = b64ToBytes(payload.kdf.salt);
  const iv   = b64ToBytes(payload.iv);
  const key  = await deriveKey(pin, salt, payload.kdf.iterations);
  const cipher = b64ToBytes(payload.ciphertext);
  // AES-GCM valida a integridade — PIN errado gera exceção aqui.
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource }, key, cipher as BufferSource,
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}

export function isEncryptedPayload(obj: unknown): obj is EncryptedPayload {
  return !!obj && typeof obj === 'object' && (obj as EncryptedPayload).encrypted === true;
}
