import { ANVISA_BRANDS } from '../data/anvisa-brands';

const BASE = 'https://rxnav.nlm.nih.gov/REST';

// Mapeamento de nomes em português → inglês (RxNorm usa nomes em inglês)
const PT_EN: Record<string, string> = {
  // Cardiovascular
  'losartana': 'losartan',
  'valsartana': 'valsartan',
  'telmisartana': 'telmisartan',
  'enalapril': 'enalapril',
  'captopril': 'captopril',
  'ramipril': 'ramipril',
  'lisinopril': 'lisinopril',
  'amlodipino': 'amlodipine',
  'anlodipino': 'amlodipine',
  'nifedipino': 'nifedipine',
  'atenolol': 'atenolol',
  'propranolol': 'propranolol',
  'metoprolol': 'metoprolol',
  'carvedilol': 'carvedilol',
  'hidroclorotiazida': 'hydrochlorothiazide',
  'furosemida': 'furosemide',
  'espironolactona': 'spironolactone',
  'digoxina': 'digoxin',
  // Anticoagulantes
  'warfarina': 'warfarin',
  'varfarina': 'warfarin',
  'rivaroxabana': 'rivaroxaban',
  'apixabana': 'apixaban',
  'dabigatrana': 'dabigatran',
  'clopidogrel': 'clopidogrel',
  'aspirina': 'aspirin',
  'aas': 'aspirin',
  'acido acetilsalicilico': 'aspirin',
  'ácido acetilsalicílico': 'aspirin',
  // Diabetes
  'metformina': 'metformin',
  'glibenclamida': 'glyburide',
  'glicazida': 'gliclazide',
  'glipizida': 'glipizide',
  'sitagliptina': 'sitagliptin',
  'empagliflozina': 'empagliflozin',
  'insulina': 'insulin',
  // Tireoide
  'levotiroxina': 'levothyroxine',
  'propiltiouracil': 'propylthiouracil',
  // Colesterol
  'atorvastatina': 'atorvastatin',
  'sinvastatina': 'simvastatin',
  'rosuvastatina': 'rosuvastatin',
  'pravastatina': 'pravastatin',
  'ezetimiba': 'ezetimibe',
  // Gástrico
  'omeprazol': 'omeprazole',
  'esomeprazol': 'esomeprazole',
  'pantoprazol': 'pantoprazole',
  'rabeprazol': 'rabeprazole',
  'ranitidina': 'ranitidine',
  // Psiquiátrico / neurológico
  'fluoxetina': 'fluoxetine',
  'sertralina': 'sertraline',
  'escitalopram': 'escitalopram',
  'citalopram': 'citalopram',
  'venlafaxina': 'venlafaxine',
  'amitriptilina': 'amitriptyline',
  'nortriptilina': 'nortriptyline',
  'clonazepam': 'clonazepam',
  'alprazolam': 'alprazolam',
  'diazepam': 'diazepam',
  'bromazepam': 'bromazepam',
  'zolpidem': 'zolpidem',
  'carbamazepina': 'carbamazepine',
  'fenitoina': 'phenytoin',
  'fenobarbital': 'phenobarbital',
  'valproato': 'valproic acid',
  'acido valproico': 'valproic acid',
  'ácido valpróico': 'valproic acid',
  'lítio': 'lithium',
  'litio': 'lithium',
  'risperidona': 'risperidone',
  'olanzapina': 'olanzapine',
  'quetiapina': 'quetiapine',
  // Anti-inflamatórios / analgésicos
  'ibuprofeno': 'ibuprofen',
  'naproxeno': 'naproxen',
  'diclofenaco': 'diclofenac',
  'nimesulida': 'nimesulide',
  'celecoxibe': 'celecoxib',
  'dipirona': 'metamizole',
  'metamizol': 'metamizole',
  'paracetamol': 'acetaminophen',
  // Corticoides
  'prednisona': 'prednisone',
  'prednisolona': 'prednisolone',
  'dexametasona': 'dexamethasone',
  'betametasona': 'betamethasone',
  // Antibióticos
  'amoxicilina': 'amoxicillin',
  'amoxicilina clavulanato': 'amoxicillin clavulanate',
  'azitromicina': 'azithromycin',
  'claritromicina': 'clarithromycin',
  'ciprofloxacino': 'ciprofloxacin',
  'levofloxacino': 'levofloxacin',
  'clindamicina': 'clindamycin',
  'metronidazol': 'metronidazole',
  'cefalexina': 'cephalexin',
  'doxiciclina': 'doxycycline',
  // Bifosfonatos
  'alendronato': 'alendronate',
  'fosamax': 'alendronate',
  'risedronato': 'risedronate',
  'ibandronato': 'ibandronate',
  'zolendronato': 'zoledronic acid',
  'acido zoledronico': 'zoledronic acid',
  'ácido zolendrónico': 'zoledronic acid',
  'zometa': 'zoledronic acid',
  // Imunossupressores
  'metotrexato': 'methotrexate',
  'ciclosporina': 'cyclosporine',
  'tacrolimus': 'tacrolimus',
  'azatioprina': 'azathioprine',
};

export interface RxDrug {
  originalName: string;
  lookupName: string;
  rxcui: string | null;
  found: boolean;
  /** Definido quando o nome foi resolvido via dicionário de marcas ANVISA */
  resolvedBrand?: string;
}

export interface DrugInteraction {
  drug1: string;
  drug2: string;
  description: string;
  severity: 'high' | 'moderate' | 'low' | 'unknown';
  source: string;
}

export function toEnglish(name: string): string {
  const key = name.toLowerCase().trim();
  return PT_EN[key] ?? ANVISA_BRANDS[key] ?? key;
}

/** Verifica se o nome foi resolvido via dicionário de marcas ANVISA */
export function resolveBrand(name: string): string | undefined {
  const key = name.toLowerCase().trim();
  // Só retorna se NÃO está no PT_EN (foi resolvido como marca comercial)
  if (PT_EN[key]) return undefined;
  return ANVISA_BRANDS[key];
}

function normalizeSeverity(s: string): DrugInteraction['severity'] {
  const l = (s ?? '').toLowerCase();
  if (l.includes('high') || l.includes('major') || l.includes('severe') || l.includes('contraindicated')) return 'high';
  if (l.includes('moderate')) return 'moderate';
  if (l.includes('low') || l.includes('minor')) return 'low';
  return 'unknown';
}

// AbortSignal.timeout() não está disponível em todos os browsers — wrapper compatível
function timedFetch(url: string, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(id));
}

export async function lookupDrug(name: string): Promise<RxDrug> {
  const lookupName = toEnglish(name);
  const resolvedBrand = resolveBrand(name);
  try {
    const res = await timedFetch(
      `${BASE}/rxcui.json?name=${encodeURIComponent(lookupName)}&search=1`,
      8000,
    );
    if (!res.ok) return { originalName: name, lookupName, rxcui: null, found: false, resolvedBrand };
    const data = await res.json();
    const rxcui: string | null = data?.idGroup?.rxnormId?.[0] ?? null;
    return { originalName: name, lookupName, rxcui, found: !!rxcui, resolvedBrand };
  } catch {
    return { originalName: name, lookupName, rxcui: null, found: false, resolvedBrand };
  }
}

// ── Classe terapêutica (ATC) via RxClass ──────────────────────────────────────
export interface DrugClassInfo {
  className: string;   // e.g. "Antineoplastic Agents"
  classId:   string;   // e.g. "L01XE07"
}

export async function lookupDrugClass(rxcui: string): Promise<DrugClassInfo | null> {
  try {
    const res = await timedFetch(
      `${BASE}/rxclass/class/byRxcui.json?rxcui=${rxcui}&relaSource=ATC`,
      8000,
    );
    if (!res.ok) return null;
    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: any[] = data?.rxclassDrugInfoList?.rxclassDrugInfo ?? [];
    if (!items.length) return null;
    // Mais específico = código ATC mais longo
    items.sort((a, b) =>
      (b.rxclassMinConceptItem?.classId?.length ?? 0) -
      (a.rxclassMinConceptItem?.classId?.length ?? 0)
    );
    const best = items[0]?.rxclassMinConceptItem;
    if (!best?.className) return null;
    return { className: best.className as string, classId: best.classId as string };
  } catch {
    return null;
  }
}

// ── Sugestão de nome (spell-check) ────────────────────────────────────────────
export async function suggestDrugName(name: string): Promise<string[]> {
  try {
    const res = await timedFetch(
      `${BASE}/spellingsuggestions.json?name=${encodeURIComponent(name)}`,
      6000,
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.suggestionGroup?.suggestionList?.suggestion ?? []) as string[];
  } catch {
    return [];
  }
}

export async function checkInteractions(rxcuis: string[]): Promise<DrugInteraction[]> {
  const unique = [...new Set(rxcuis)].slice(0, 12);
  if (unique.length < 2) return [];

  try {
    const res = await timedFetch(
      `${BASE}/interaction/list.json?rxcuis=${unique.join('+')}`,
      12000,
    );
    if (!res.ok) return [];
    const data = await res.json();

    const interactions: DrugInteraction[] = [];
    const seen = new Set<string>();

    for (const group of data?.fullInteractionTypeGroup ?? []) {
      const source: string = group.sourceName ?? 'RxNav';
      for (const type of group.fullInteractionType ?? []) {
        const drug1: string = type.minConcept?.[0]?.name ?? '';
        const drug2: string = type.minConcept?.[1]?.name ?? '';
        for (const pair of type.interactionPair ?? []) {
          const severity = normalizeSeverity(pair.severity ?? '');
          const description: string = pair.description ?? '';
          const key = `${drug1}|${drug2}|${description.slice(0, 60)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          interactions.push({ drug1, drug2, description, severity, source });
        }
      }
    }

    // Ordenar por severidade
    const order: Record<DrugInteraction['severity'], number> = { high: 0, moderate: 1, low: 2, unknown: 3 };
    return interactions.sort((a, b) => order[a.severity] - order[b.severity]);
  } catch {
    return [];
  }
}
