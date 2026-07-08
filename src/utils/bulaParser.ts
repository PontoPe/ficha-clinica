// ── Leitura de bula por PROGRAMAÇÃO (sem IA) ──────────────────────────────────
// Extrai texto do PDF no próprio navegador (pdfjs), separa as seções padrão
// ANVISA por regex e cruza com o catálogo clínico local. Nenhum dado sai do
// dispositivo. A IA (claudeAnalysis.ts) só é acionada quando esta camada não
// resolve — bula escaneada (sem texto) ou princípio ativo fora do catálogo.

import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getMedicationEntries } from './medicationDatabase';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

// ── Extração de texto do PDF ──────────────────────────────────────────────────
/**
 * Lê a camada de texto de um PDF. Retorna string vazia quando o PDF é uma
 * imagem escaneada (sem texto embutido) — sinal para cair na IA (OCR).
 */
export async function extractPdfText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const parts: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const line = content.items
      .map(it => ('str' in it ? it.str : ''))
      .join(' ');
    parts.push(line);
  }
  await pdf.destroy();
  return parts.join('\n');
}

// ── Separação por seções padrão ANVISA ────────────────────────────────────────
// Cobre tanto a bula do profissional (COMPOSIÇÃO / CONTRAINDICAÇÕES / INTERAÇÕES
// MEDICAMENTOSAS) quanto a bula do paciente (seções numeradas por pergunta).
export interface BulaSections {
  composicao?: string;
  contraindicacoes?: string;
  interacoes?: string;
  advertencias?: string;
}

const SECTION_PATTERNS: { key: keyof BulaSections; re: RegExp }[] = [
  { key: 'composicao',       re: /COMPOSI[ÇC][ÃA]O/i },
  { key: 'contraindicacoes', re: /CONTRA-?INDICA[ÇC][ÕO]ES|QUANDO N[ÃA]O DEVO USAR ESTE MEDICAMENTO/i },
  { key: 'interacoes',       re: /INTERA[ÇC][ÕO]ES MEDICAMENTOSAS|INTERA[ÇC][ÕO]ES COM|INTERA[ÇC][ÕO]ES/i },
  { key: 'advertencias',     re: /ADVERT[ÊE]NCIAS E PRECAU[ÇC][ÕO]ES|O QUE DEVO SABER ANTES DE USAR/i },
];

// Headers que não capturamos mas servem de FRONTEIRA — impedem que uma seção
// capturada "vaze" para dentro da seguinte.
const STOP_PATTERNS: RegExp[] = [
  /REA[ÇC][ÕO]ES ADVERSAS|QUAIS OS MALES QUE ESTE MEDICAMENTO PODE ME CAUSAR/i,
  /POSOLOGIA|COMO DEVO USAR ESTE MEDICAMENTO/i,
  /SUPERDOSE|O QUE FAZER SE ALGU[ÉE]M USAR/i,
  /INDICA[ÇC][ÕO]ES|PARA QUE ESTE MEDICAMENTO [ÉE] INDICADO/i,
  /APRESENTA[ÇC][ÕO]ES/i,
  /DIZERES LEGAIS/i,
  /ARMAZENAGEM|ONDE, COMO E POR QUANTO TEMPO/i,
  /RESULTADOS DE EFIC[ÁA]CIA/i,
  /CARACTER[ÍI]STICAS FARMACOL[ÓO]GICAS|COMO ESTE MEDICAMENTO FUNCIONA/i,
];

const MAX_SECTION_CHARS = 1500; // corta seções longas para exibição

/** Localiza o início de cada seção e devolve o texto até a próxima seção. */
export function splitBulaSections(text: string): BulaSections {
  const hits: { key: keyof BulaSections; start: number; end: number }[] = [];
  for (const { key, re } of SECTION_PATTERNS) {
    const m = re.exec(text);
    if (m) hits.push({ key, start: m.index, end: m.index + m[0].length });
  }
  if (hits.length === 0) return {};

  // Fronteiras: início de qualquer header conhecido (capturado ou não).
  const boundaries: number[] = hits.map(h => h.start);
  for (const re of STOP_PATTERNS) {
    const m = re.exec(text);
    if (m) boundaries.push(m.index);
  }
  boundaries.sort((a, b) => a - b);

  // Ordena pela posição no texto para fatiar entre cabeçalhos consecutivos.
  hits.sort((a, b) => a.start - b.start);

  const out: BulaSections = {};
  for (const cur of hits) {
    // fim = próxima fronteira após o header atual, ou +MAX_SECTION_CHARS
    const next = boundaries.find(b => b > cur.end);
    const sliceEnd = next !== undefined ? next : Math.min(text.length, cur.end + MAX_SECTION_CHARS);
    const body = text.slice(cur.end, sliceEnd).replace(/\s+/g, ' ').trim();
    if (body && !out[cur.key]) out[cur.key] = body.slice(0, MAX_SECTION_CHARS);
  }
  return out;
}

// ── Fármacos odontológicos para cruzamento textual ────────────────────────────
// Termos buscados literalmente na seção de interações da bula. Achado = trecho
// citado como está no documento (não é interpretação, é extração).
const DENTAL_TERMS = [
  'lidocaína', 'mepivacaína', 'articaína', 'bupivacaína', 'prilocaína',
  'epinefrina', 'adrenalina', 'vasoconstritor', 'felipressina', 'noradrenalina',
  'ibuprofeno', 'diclofenaco', 'naproxeno', 'nimesulida', 'cetoprofeno',
  'anti-inflamatório', 'aine', 'aines',
  'paracetamol', 'dipirona',
  'amoxicilina', 'clavulanato', 'penicilina', 'clindamicina', 'metronidazol',
  'azitromicina', 'claritromicina',
  'ácido acetilsalicílico', 'aas', 'salicilato',
  'corticoide', 'corticosteroide', 'dexametasona', 'betametasona',
  'benzodiazepínico', 'midazolam', 'diazepam', 'anestésico',
];

export interface BulaTermHit {
  termos: string[];  // todos os fármacos odonto citados na frase
  trecho: string;    // frase da bula onde os termos aparecem
}

/** Extrai frases da bula que citam fármacos usados em odontologia. */
export function findDentalMentions(sections: BulaSections): BulaTermHit[] {
  const haystack = [sections.interacoes, sections.advertencias, sections.contraindicacoes]
    .filter(Boolean)
    .join(' ');
  if (!haystack) return [];

  const sentences = haystack.split(/(?<=[.;!?])\s+/);
  // Agrupa por FRASE: uma frase citando vários fármacos vira um hit com todos
  // os termos (evita duplicar o trecho e evita perder termos no dedupe).
  const bySentence = new Map<string, Set<string>>();

  for (const term of DENTAL_TERMS) {
    const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    for (const s of sentences) {
      if (re.test(s)) {
        const key = s.trim().slice(0, 240);
        if (!bySentence.has(key)) bySentence.set(key, new Set());
        bySentence.get(key)!.add(term);
        break; // primeiro trecho por termo é suficiente
      }
    }
  }

  return [...bySentence.entries()].map(([trecho, termos]) => ({
    termos: [...termos],
    trecho,
  }));
}

// ── Resultado consolidado da camada local ─────────────────────────────────────
export interface LocalBulaResult {
  hasText: boolean;                 // false → PDF escaneado, precisa de IA (OCR)
  principioAtivo: string | null;    // do catálogo local, quando reconhecido
  classeTerapeutica: string | null; // do catálogo local
  cuidadosOdontologicos: string | null; // do catálogo local
  matchedCatalog: boolean;          // princípio ativo encontrado no catálogo local
  contraindicacoes: string | null;  // trecho literal da bula
  mencoesOdontologicas: BulaTermHit[]; // trechos literais citando fármacos odonto
  needsAI: boolean;                 // recomenda acionar a IA para completar
}

/**
 * Analisa a bula usando só programação. `drugName` é o nome digitado pelo
 * paciente — resolve classe/cuidados pelo catálogo local sem sequer abrir o PDF.
 */
export async function analyzeBulaLocally(file: File, drugName: string): Promise<LocalBulaResult> {
  // 1. Catálogo local a partir do nome digitado (instantâneo, offline).
  const entry = getMedicationEntries(drugName)[0];
  const info = entry?.info ?? null;

  // 2. Texto do PDF.
  let text = '';
  try {
    text = await extractPdfText(file);
  } catch {
    text = '';
  }
  const hasText = text.replace(/\s/g, '').length > 40;

  const sections = hasText ? splitBulaSections(text) : {};
  const mencoes = hasText ? findDentalMentions(sections) : [];

  const matchedCatalog = info !== null;
  // Precisa de IA quando: PDF sem texto (escaneado) OU nada foi extraído E o
  // fármaco não está no catálogo (nenhuma fonte local respondeu).
  const gotSomething = matchedCatalog || Boolean(sections.contraindicacoes) || mencoes.length > 0;
  const needsAI = !hasText || !gotSomething;

  return {
    hasText,
    principioAtivo: info?.salt ?? entry?.resolvedBrand ?? null,
    classeTerapeutica: info?.fn ?? null,
    cuidadosOdontologicos: info?.care ?? null,
    matchedCatalog,
    contraindicacoes: sections.contraindicacoes ?? null,
    mencoesOdontologicas: mencoes,
    needsAI,
  };
}
