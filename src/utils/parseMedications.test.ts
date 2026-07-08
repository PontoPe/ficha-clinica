import { describe, it, expect } from 'vitest';
import { parseMedicationNames } from './parseMedications';

describe('parseMedicationNames', () => {
  it('separa por vírgula, ponto-e-vírgula e quebra de linha', () => {
    expect(parseMedicationNames('Losartana, Metformina; Sinvastatina\nOmeprazol'))
      .toEqual(['Losartana', 'Metformina', 'Sinvastatina', 'Omeprazol']);
  });

  it('remove dosagem (mg, mcg, UI...)', () => {
    expect(parseMedicationNames('Losartana 50mg, Levotiroxina 75mcg'))
      .toEqual(['Losartana', 'Levotiroxina']);
  });

  it('remove posologia (1x, ao dia, manhã...)', () => {
    expect(parseMedicationNames('Metformina 850mg 2x ao dia'))
      .toEqual(['Metformina']);
  });

  it('remove conteúdo entre parênteses', () => {
    expect(parseMedicationNames('Varfarina (uso contínuo)'))
      .toEqual(['Varfarina']);
  });

  it('descarta fragmentos curtos e texto vazio', () => {
    expect(parseMedicationNames('')).toEqual([]);
    expect(parseMedicationNames('ab, Dipirona')).toEqual(['Dipirona']);
  });
});
