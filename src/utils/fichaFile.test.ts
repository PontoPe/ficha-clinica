import { describe, it, expect } from 'vitest';
import { buildDelta, readFichaText, getChangedFields } from './fichaFile';
import { encryptFicha } from './fichaCrypto';
import { initialFormData, FormData } from '../types/form';

function withName(name: string): FormData {
  return {
    ...initialFormData,
    identification: { ...initialFormData.identification, fullName: name },
  };
}

describe('buildDelta', () => {
  it('estado inicial gera delta vazio', () => {
    expect(buildDelta(initialFormData)).toEqual({});
  });

  it('só campos alterados entram no delta', () => {
    const delta = buildDelta(withName('João'));
    expect(delta.identification).toEqual({ fullName: 'João' });
    expect(delta.medications).toBeUndefined();
  });
});

describe('readFichaText', () => {
  it('lê envelope de texto claro { _type, data }', async () => {
    const text = JSON.stringify({
      _type: 'ficha-clinica', _version: 1, savedAt: 'x',
      data: { identification: { fullName: 'Ana' } },
    });
    const res = await readFichaText(text);
    expect(res.ok).toBe(true);
    if (res.ok) expect((res.data.identification as { fullName?: string })?.fullName).toBe('Ana');
  });

  it('aceita delta cru (retrocompat)', async () => {
    const res = await readFichaText(JSON.stringify({ identification: { fullName: 'Ana' } }));
    expect(res.ok).toBe(true);
  });

  it('JSON inválido → invalid', async () => {
    const res = await readFichaText('não é json');
    expect(res).toEqual({ ok: false, reason: 'invalid' });
  });

  it('arquivo cifrado sem PIN → need-pin', async () => {
    const enc = await encryptFicha({ identification: { fullName: 'Ana' } }, '123456');
    const res = await readFichaText(JSON.stringify(enc));
    expect(res).toEqual({ ok: false, reason: 'need-pin' });
  });

  it('arquivo cifrado com PIN errado → bad-pin', async () => {
    const enc = await encryptFicha({ identification: { fullName: 'Ana' } }, '123456');
    const res = await readFichaText(JSON.stringify(enc), '000000');
    expect(res).toEqual({ ok: false, reason: 'bad-pin' });
  });

  it('arquivo cifrado com PIN certo → dados', async () => {
    const enc = await encryptFicha({ identification: { fullName: 'Ana' } }, '123456');
    const res = await readFichaText(JSON.stringify(enc), '123456');
    expect(res.ok).toBe(true);
    if (res.ok) expect((res.data.identification as { fullName?: string })?.fullName).toBe('Ana');
  });
});

describe('getChangedFields', () => {
  it('sem mudança → conjunto vazio', () => {
    expect(getChangedFields(initialFormData, initialFormData).size).toBe(0);
  });

  it('detecta campo alterado com chave section.key', () => {
    const changed = getChangedFields(withName('Novo'), initialFormData);
    expect(changed.has('identification.fullName')).toBe(true);
    expect(changed.size).toBe(1);
  });
});
