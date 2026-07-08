import { describe, it, expect } from 'vitest';
import { getMedicationEntries } from './medicationDatabase';

describe('getMedicationEntries', () => {
  it('nome PT com dosagem resolve para o catálogo local', () => {
    const [entry] = getMedicationEntries('Losartana 50mg');
    expect(entry.original).toBe('Losartana 50mg');
    expect(entry.info).not.toBeNull();
    expect(entry.info?.salt).toMatch(/Losartana/i);
  });

  it('múltiplos medicamentos em uma linha', () => {
    const entries = getMedicationEntries('Losartana 50mg, Metformina 850mg');
    expect(entries).toHaveLength(2);
    expect(entries.every(e => e.info !== null)).toBe(true);
  });

  it('medicamento desconhecido → info null (candidato a IA)', () => {
    const [entry] = getMedicationEntries('Medicamento Inexistente XYZ');
    expect(entry.info).toBeNull();
  });

  it('nome composto cai no fallback da primeira palavra', () => {
    const [entry] = getMedicationEntries('amoxicillin clavulanate');
    expect(entry.info).not.toBeNull();
  });
});
