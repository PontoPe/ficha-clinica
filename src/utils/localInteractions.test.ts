import { describe, it, expect } from 'vitest';
import { getLocalInteractions } from './localInteractions';

describe('getLocalInteractions', () => {
  it('varfarina (nome PT) dispara alerta de alta severidade', () => {
    const ints = getLocalInteractions(['varfarina']);
    expect(ints.length).toBeGreaterThan(0);
    expect(ints[0].severity).toBe('high');
    expect(ints[0].description).toMatch(/INR/);
  });

  it('warfarin (nome EN) também dispara', () => {
    expect(getLocalInteractions(['warfarin']).length).toBeGreaterThan(0);
  });

  it('losartana dispara alerta moderado de AINEs', () => {
    const ints = getLocalInteractions(['losartana']);
    expect(ints.some(i => i.severity === 'moderate' && /AINEs/.test(i.drug2))).toBe(true);
  });

  it('AAS resolve para aspirina e alerta antiagregante', () => {
    const ints = getLocalInteractions(['aas']);
    expect(ints.some(i => i.severity === 'high')).toBe(true);
  });

  it('medicamento desconhecido → nenhum alerta', () => {
    expect(getLocalInteractions(['xyzabc'])).toEqual([]);
  });

  it('resultado ordenado por severidade (high primeiro)', () => {
    const ints = getLocalInteractions(['metformina', 'varfarina']);
    const sevs = ints.map(i => i.severity);
    const firstLow = sevs.indexOf('low');
    const lastHigh = sevs.lastIndexOf('high');
    if (firstLow !== -1 && lastHigh !== -1) expect(lastHigh).toBeLessThan(firstLow);
  });

  it('não duplica alerta para o mesmo fármaco+alvo', () => {
    const ints = getLocalInteractions(['varfarina', 'varfarina']);
    const keys = ints.map(i => `${i.drug1}|${i.drug2}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
