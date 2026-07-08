import { describe, it, expect } from 'vitest';
import { encryptFicha, decryptFicha, isEncryptedPayload, EncryptedPayload } from './fichaCrypto';

const SAMPLE = { identification: { fullName: 'Maria Silva' }, medications: { medicationsList: 'Varfarina 5mg' } };

describe('fichaCrypto', () => {
  it('roundtrip: encripta e decripta com o mesmo PIN', async () => {
    const payload = await encryptFicha(SAMPLE, '123456');
    const out = await decryptFicha(payload, '123456');
    expect(out).toEqual(SAMPLE);
  });

  it('PIN errado lança erro (AES-GCM falha autenticação)', async () => {
    const payload = await encryptFicha(SAMPLE, '123456');
    await expect(decryptFicha(payload, '654321')).rejects.toThrow();
  });

  it('envelope tem formato e parâmetros esperados', async () => {
    const payload = await encryptFicha(SAMPLE, 'pin');
    expect(payload._type).toBe('ficha-clinica');
    expect(payload.encrypted).toBe(true);
    expect(payload.kdf.name).toBe('PBKDF2');
    expect(payload.kdf.iterations).toBeGreaterThanOrEqual(210_000);
    // ciphertext não contém o texto claro
    expect(payload.ciphertext).not.toContain('Maria');
  });

  it('salt e IV são únicos por arquivo (mesmo dado + PIN → envelopes diferentes)', async () => {
    const a = await encryptFicha(SAMPLE, 'pin');
    const b = await encryptFicha(SAMPLE, 'pin');
    expect(a.kdf.salt).not.toBe(b.kdf.salt);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it('isEncryptedPayload distingue envelope cifrado de objeto comum', async () => {
    const payload = await encryptFicha(SAMPLE, 'pin');
    expect(isEncryptedPayload(payload)).toBe(true);
    expect(isEncryptedPayload({ data: {} })).toBe(false);
    expect(isEncryptedPayload(null)).toBe(false);
    expect(isEncryptedPayload('string')).toBe(false);
  });

  it('payload adulterado é rejeitado (integridade GCM)', async () => {
    const payload = await encryptFicha(SAMPLE, 'pin');
    const raw = atob(payload.ciphertext);
    // vira o primeiro byte
    const flipped = String.fromCharCode(raw.charCodeAt(0) ^ 0xff) + raw.slice(1);
    const tampered: EncryptedPayload = { ...payload, ciphertext: btoa(flipped) };
    await expect(decryptFicha(tampered, 'pin')).rejects.toThrow();
  });
});
