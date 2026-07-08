import { describe, it, expect } from 'vitest';
import { splitBulaSections, findDentalMentions } from './bulaParser';

const BULA = `MAREVAN varfarina sódica APRESENTAÇÕES Comprimidos de 5 mg.
COMPOSIÇÃO Cada comprimido contém varfarina sódica 5 mg e excipientes.
INDICAÇÕES Profilaxia e tratamento de tromboembolismo.
CONTRAINDICAÇÕES Contraindicado em gestantes e em sangramento ativo.
ADVERTÊNCIAS E PRECAUÇÕES Anti-inflamatórios não esteroidais aumentam o risco de sangramento.
INTERAÇÕES MEDICAMENTOSAS O efeito é potencializado por metronidazol e por amoxicilina, elevando o INR. O ácido acetilsalicílico (AAS) aumenta o risco de hemorragia.
REAÇÕES ADVERSAS Hemorragia é a mais comum.`;

describe('splitBulaSections', () => {
  it('separa as seções padrão ANVISA', () => {
    const s = splitBulaSections(BULA);
    expect(s.composicao).toMatch(/varfarina sódica 5 mg/);
    expect(s.contraindicacoes).toMatch(/gestantes/);
    expect(s.interacoes).toMatch(/metronidazol/);
    expect(s.advertencias).toMatch(/Anti-inflamatórios/);
  });

  it('seção termina onde a próxima começa (não vaza)', () => {
    const s = splitBulaSections(BULA);
    expect(s.contraindicacoes).not.toMatch(/INTERAÇÕES/);
    expect(s.interacoes).not.toMatch(/REAÇÕES ADVERSAS.*comum/);
  });

  it('bula do paciente: header em forma de pergunta também casa', () => {
    const s = splitBulaSections('QUANDO NÃO DEVO USAR ESTE MEDICAMENTO? Se você é alérgico ao princípio ativo.');
    expect(s.contraindicacoes).toMatch(/alérgico/);
  });

  it('texto sem headers → objeto vazio', () => {
    expect(splitBulaSections('texto qualquer sem estrutura')).toEqual({});
  });
});

describe('findDentalMentions', () => {
  it('extrai frases literais citando fármacos odontológicos', () => {
    const s = splitBulaSections(BULA);
    const hits = findDentalMentions(s);
    const termos = hits.flatMap(h => h.termos);
    expect(termos).toContain('amoxicilina');
    expect(termos).toContain('metronidazol');
    // frase com dois fármacos vira UM hit com ambos os termos
    const both = hits.find(h => h.termos.includes('amoxicilina'));
    expect(both?.termos).toContain('metronidazol');
    // trecho é literal, vindo da bula
    expect(both?.trecho).toMatch(/INR/);
  });

  it('sem seções relevantes → vazio', () => {
    expect(findDentalMentions({})).toEqual([]);
  });
});
