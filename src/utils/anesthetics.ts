import { FormData } from '../types/form';
import { toEnglish } from '../services/rxnav';
import { parseMedicationNames } from './parseMedications';

// ── Tipos ─────────────────────────────────────────────────────────────────────
export type AnestheticBase = 'lidocaine' | 'mepivacaine' | 'articaine' | 'prilocaine' | 'bupivacaine';
export type Vasoconstrictor  = 'epinephrine' | 'felypressin' | 'none';
export type Preservative     = 'metabisulfite' | 'none';

export interface Anesthetic {
  id: string;
  name: string;
  base: AnestheticBase;
  /** Nome do sal anestésico com concentração */
  saltName: string;
  vasoconstrictor: Vasoconstrictor;
  vcConc?: string;          // "1:100.000", "1:200.000"
  /** Nome completo do vasoconstritor ou "Nenhum" */
  vcName: string;
  concentration: string;    // "2%", "3%", "4%"
  /** Conservante/antioxidante do vasoconstritor */
  preservative: Preservative;
  /** Nome do conservante para exibição */
  preservativeName: string;
  mgPerCarpule: number;
  epiMgPerCarpule?: number; // mg de epinefrina por tubete
  maxCarpules: number;      // adulto saudável (70 kg)
  brands: string;
  note: string;
}

export interface AnestheticAlert {
  severity: 'high' | 'moderate' | 'low';
  text: string;
}

export interface EvaluationResult {
  anesthetic: Anesthetic;
  status: 'safe' | 'caution' | 'avoid';
  alerts: AnestheticAlert[];
  maxEpiNote?: string;
  recommendation: string;
}

// ── Catálogo ──────────────────────────────────────────────────────────────────
export const ANESTHETICS: Anesthetic[] = [
  {
    id: 'lido-epi-100',
    name: 'Lidocaína 2% + Epinefrina 1:100.000',
    base: 'lidocaine',
    saltName: 'Lidocaína cloridrato 2%',
    vasoconstrictor: 'epinephrine', vcConc: '1:100.000',
    vcName: 'Epinefrina (adrenalina) 1:100.000',
    concentration: '2%',
    preservative: 'metabisulfite',
    preservativeName: 'Metabissulfito de sódio',
    mgPerCarpule: 36, epiMgPerCarpule: 0.018, maxCarpules: 13,
    brands: 'Alphacaine · Xylestesin · DFL',
    note: 'Referência padrão. Duração pulpar ≈ 60 min, tecidos moles ≈ 3–5 h.',
  },
  {
    id: 'lido-epi-200',
    name: 'Lidocaína 2% + Epinefrina 1:200.000',
    base: 'lidocaine',
    saltName: 'Lidocaína cloridrato 2%',
    vasoconstrictor: 'epinephrine', vcConc: '1:200.000',
    vcName: 'Epinefrina (adrenalina) 1:200.000',
    concentration: '2%',
    preservative: 'metabisulfite',
    preservativeName: 'Metabissulfito de sódio',
    mgPerCarpule: 36, epiMgPerCarpule: 0.009, maxCarpules: 13,
    brands: 'Xylestesin 1:200.000 · Alphacaine S',
    note: 'Metade da epinefrina. Boa escolha quando se deseja menor impacto cardiovascular.',
  },
  {
    id: 'mepi-epi',
    name: 'Mepivacaína 2% + Epinefrina 1:100.000',
    base: 'mepivacaine',
    saltName: 'Mepivacaína cloridrato 2%',
    vasoconstrictor: 'epinephrine', vcConc: '1:100.000',
    vcName: 'Epinefrina (adrenalina) 1:100.000',
    concentration: '2%',
    preservative: 'metabisulfite',
    preservativeName: 'Metabissulfito de sódio',
    mgPerCarpule: 36, epiMgPerCarpule: 0.018, maxCarpules: 11,
    brands: 'Mepiadre 2%',
    note: 'Perfil semelhante à lidocaína. Alternativa em hipersensibilidade a lidocaína.',
  },
  {
    id: 'mepi-plain',
    name: 'Mepivacaína 3% (sem vasoconstritor)',
    base: 'mepivacaine',
    saltName: 'Mepivacaína cloridrato 3%',
    vasoconstrictor: 'none',
    vcName: 'Nenhum',
    concentration: '3%',
    preservative: 'none',
    preservativeName: 'Nenhum',
    mgPerCarpule: 54, maxCarpules: 6,
    brands: 'Mepiadre 3%',
    note: 'Indica quando vasoconstritores são CI. Duração pulpar curta (≈ 20 min). Sem hemostasia.',
  },
  {
    id: 'artic-epi-100',
    name: 'Articaína 4% + Epinefrina 1:100.000',
    base: 'articaine',
    saltName: 'Articaína cloridrato 4%',
    vasoconstrictor: 'epinephrine', vcConc: '1:100.000',
    vcName: 'Epinefrina (adrenalina) 1:100.000',
    concentration: '4%',
    preservative: 'metabisulfite',
    preservativeName: 'Metabissulfito de sódio',
    mgPerCarpule: 72, epiMgPerCarpule: 0.018, maxCarpules: 7,
    brands: 'Ultracain DS · Septocaine · DFL Articaína',
    note: 'Excelente difusão tecidual. Preferida para infiltrações em mandíbula e áreas densas.',
  },
  {
    id: 'artic-epi-200',
    name: 'Articaína 4% + Epinefrina 1:200.000',
    base: 'articaine',
    saltName: 'Articaína cloridrato 4%',
    vasoconstrictor: 'epinephrine', vcConc: '1:200.000',
    vcName: 'Epinefrina (adrenalina) 1:200.000',
    concentration: '4%',
    preservative: 'metabisulfite',
    preservativeName: 'Metabissulfito de sódio',
    mgPerCarpule: 72, epiMgPerCarpule: 0.009, maxCarpules: 7,
    brands: 'Ultracain D',
    note: 'Menor carga de epinefrina com boa difusão. Indicada em procedimentos extensos.',
  },
  {
    id: 'prilo-feli',
    name: 'Prilocaína 3% + Felipressina 0,03 UI/mL',
    base: 'prilocaine',
    saltName: 'Prilocaína cloridrato 3%',
    vasoconstrictor: 'felypressin',
    vcName: 'Felipressina (octapressina) 0,03 UI/mL',
    concentration: '3%',
    preservative: 'none',
    preservativeName: 'Nenhum (sem sulfito)',
    mgPerCarpule: 54, maxCarpules: 6,
    brands: 'Citanest com Octapressina',
    note: 'Alternativa quando epinefrina é CI (β-bloq. não-seletivo, TCA). Contraindicada na gestação.',
  },
  {
    id: 'bupiv-epi',
    name: 'Bupivacaína 0,5% + Epinefrina 1:200.000',
    base: 'bupivacaine',
    saltName: 'Bupivacaína cloridrato 0,5%',
    vasoconstrictor: 'epinephrine', vcConc: '1:200.000',
    vcName: 'Epinefrina (adrenalina) 1:200.000',
    concentration: '0,5%',
    preservative: 'metabisulfite',
    preservativeName: 'Metabissulfito de sódio',
    mgPerCarpule: 9, epiMgPerCarpule: 0.009, maxCarpules: 10,
    brands: 'Neocaína · Marcaína',
    note: 'Longa duração (4–10 h). Para procedimentos extensos. Maior cardiotoxicidade — evitar em cardiopatas.',
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function getMedNames(formData: FormData): string[] {
  const { takesMedications, medicationsList } = formData.medications;
  if (!takesMedications || !medicationsList.trim()) return [];
  return parseMedicationNames(medicationsList).map(n => toEnglish(n.toLowerCase().trim()));
}

function matchesDrug(medNames: string[], drugs: string[]): boolean {
  return medNames.some(n => drugs.some(d => n === d || n.startsWith(d + ' ') || d.startsWith(n)));
}

function sortAlerts(alerts: AnestheticAlert[]): AnestheticAlert[] {
  const order = { high: 0, moderate: 1, low: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

/** Verifica se o campo de alergias menciona sulfito/sulfato */
function hasSulfiteAllergy(formData: FormData): boolean {
  const { hasAllergies, allergiesList } = formData.medications;
  if (!hasAllergies || !allergiesList) return false;
  const txt = allergiesList.toLowerCase();
  return /sulfito|sulfite|sulfit|bisulfito|metabissulfito/.test(txt);
}

// ── Alertas de perfil (independentes de qual anestésico será escolhido) ───────
export function getProfileAlerts(formData: FormData): AnestheticAlert[] {
  const alerts: AnestheticAlert[] = [];
  const med = getMedNames(formData);
  const gh  = formData.generalHealth;

  // MAOIs
  if (matchesDrug(med, ['phenelzine', 'tranylcypromine', 'selegiline', 'moclobemide'])) {
    alerts.push({ severity: 'high',
      text: 'IMAO em uso: CONTRAINDICAÇÃO ABSOLUTA a qualquer anestésico com epinefrina. Usar mepivacaína 3% (sem VC) ou prilocaína com felipressina.' });
  }
  // Beta-bloqueadores não-seletivos
  if (matchesDrug(med, ['propranolol', 'carvedilol', 'nadolol'])) {
    alerts.push({ severity: 'high',
      text: 'Beta-bloqueador não-seletivo (propranolol/carvedilol): epinefrina CONTRAINDICADA — risco de hipertensão paradoxal. Preferir mepivacaína 3% ou prilocaína com felipressina.' });
  }
  // Beta-bloqueadores seletivos
  if (matchesDrug(med, ['atenolol', 'metoprolol', 'bisoprolol', 'nebivolol'])) {
    alerts.push({ severity: 'moderate',
      text: 'Beta-bloqueador β₁-seletivo: limitar epinefrina a 0,04 mg por consulta (≈ 2 tubetes 1:100.000 ou 4 tubetes 1:200.000). Monitorar PA e FC.' });
  }
  // ADTs
  if (matchesDrug(med, ['amitriptyline', 'nortriptyline', 'clomipramine', 'imipramine'])) {
    alerts.push({ severity: 'moderate',
      text: 'Antidepressivo tricíclico: potencializa epinefrina. Limitar a 0,04 mg (2 tubetes 1:100.000). Reclinar o paciente gradualmente ao final.' });
  }
  // Gestante + felipressina
  if (gh.pregnant === true) {
    alerts.push({ severity: 'high',
      text: 'GESTANTE: felipressina CONTRAINDICADA (risco de contrações uterinas). Usar lidocaína + epinefrina em dose mínima. Preferir 2.º trimestre.' });
  }
  // Hipertensão
  if (gh.hypertension) {
    alerts.push({ severity: 'moderate',
      text: 'Hipertensão: verificar PA antes do atendimento (não atender se ≥ 180/110 mmHg). Limitar epinefrina a 0,04 mg por consulta.' });
  }
  // Doença cardíaca / arritmia / marca-passo
  if (gh.heartDisease || gh.arrhythmia || gh.pacemaker || gh.congestiveHeart || gh.heartAttack || gh.anginaPectoris) {
    alerts.push({ severity: 'moderate',
      text: 'Doença cardíaca: limitar epinefrina a 0,04 mg. Injetar lentamente (1 mL/min). Aspirar antes de cada injeção. Bupivacaína contraindicada. Avaliação cardiológica prévia em procedimentos eletivos.' });
  }
  // Hepatopatia
  if (gh.liverDisease || gh.cirrhosis) {
    alerts.push({ severity: 'moderate',
      text: 'Hepatopatia: anestésicos amino-amida (lidocaína, mepivacaína, prilocaína) são metabolizados pelo fígado. Reduzir dose máxima em 50% e ampliar intervalo entre consultas.' });
  }
  // Anemia
  if (gh.anemia) {
    alerts.push({ severity: 'moderate',
      text: 'Anemia: prilocaína pode causar metemoglobinemia (metabólito ortotoluidina). Preferir lidocaína ou articaína.' });
  }
  // Epilepsia
  if (gh.epilepsy) {
    alerts.push({ severity: 'low',
      text: 'Epilepsia: lidocaína pode baixar limiar convulsivo em doses tóxicas. Manter dose dentro dos limites. Alguns autores preferem lidocaína à articaína (maior lipossolubilidade da articaína).' });
  }
  // Tireoide
  if (gh.thyroidProblem && matchesDrug(med, ['levothyroxine', 'propylthiouracil'])) {
    alerts.push({ severity: 'low',
      text: 'Problema de tireoide em uso de medicação: verificar controle. Hipertireoidismo não controlado potencializa epinefrina.' });
  }
  // Asma + metabissulfito (conservante de todas as soluções com epinefrina)
  if (gh.asthma) {
    alerts.push({ severity: 'high',
      text: 'ASMA: metabissulfito de sódio (conservante/antioxidante presente em todas as soluções com epinefrina) pode desencadear broncoespasmo grave. Preferir mepivacaína 3% (sem vasoconstritor, sem sulfito) ou prilocaína 3% com felipressina (sem sulfito).' });
  }
  // Dificuldade respiratória (não asma) + metabissulfito
  if (gh.breathingDifficulty && !gh.asthma) {
    alerts.push({ severity: 'moderate',
      text: 'Dificuldade respiratória: metabissulfito de sódio (conservante das soluções com epinefrina) pode agravar broncoespasmo. Considerar mepivacaína 3% ou prilocaína com felipressina como alternativas sem sulfito.' });
  }
  // Alergia registrada a sulfitos
  if (hasSulfiteAllergy(formData)) {
    alerts.push({ severity: 'high',
      text: 'ALERGIA A SULFITO registrada: contraindicadas TODAS as soluções com epinefrina (contêm metabissulfito de sódio como conservante). Usar exclusivamente mepivacaína 3% (sem vasoconstritor) ou prilocaína com felipressina.' });
  }

  return sortAlerts(alerts);
}

// ── Avaliação de anestésico específico ────────────────────────────────────────
export function evaluateAnesthetic(id: string, formData: FormData): EvaluationResult | null {
  const anesthetic = ANESTHETICS.find(a => a.id === id);
  if (!anesthetic) return null;

  const alerts: AnestheticAlert[] = [];
  const med = getMedNames(formData);
  const gh  = formData.generalHealth;

  // ─ Epinefrina ───────────────────────────────────────────────────────────────
  if (anesthetic.vasoconstrictor === 'epinephrine') {

    if (matchesDrug(med, ['phenelzine', 'tranylcypromine', 'selegiline', 'moclobemide'])) {
      alerts.push({ severity: 'high',
        text: 'IMAO: CONTRAINDICAÇÃO ABSOLUTA. Risco de crise hipertensiva grave e fatal. Substituir por mepivacaína 3% ou prilocaína com felipressina.' });
    }

    if (matchesDrug(med, ['propranolol', 'carvedilol', 'nadolol'])) {
      alerts.push({ severity: 'high',
        text: 'Beta-bloqueador não-seletivo: epinefrina CONTRAINDICADA. Bloqueio β₂ + ação α livre → hipertensão paradoxal + bradicardia reflexa. Usar mepivacaína 3% ou prilocaína com felipressina.' });
    }

    if (matchesDrug(med, ['atenolol', 'metoprolol', 'bisoprolol', 'nebivolol'])) {
      const lim = anesthetic.vcConc === '1:100.000' ? '2 tubetes 1:100.000' : '4 tubetes 1:200.000';
      alerts.push({ severity: 'moderate',
        text: `Beta-bloqueador β₁-seletivo: limitar epinefrina a 0,04 mg (máx. ${lim} por consulta). Monitorar PA e FC.` });
    }

    if (matchesDrug(med, ['amitriptyline', 'nortriptyline', 'clomipramine', 'imipramine'])) {
      const lim = anesthetic.vcConc === '1:100.000' ? '2 tubetes 1:100.000' : '4 tubetes 1:200.000';
      alerts.push({ severity: 'moderate',
        text: `ADT potencializa efeito CV da epinefrina. Limitar a 0,04 mg (máx. ${lim}). Monitorar FC/PA. Reclinar o paciente gradualmente.` });
    }

    if (gh.hypertension) {
      const lim = anesthetic.vcConc === '1:100.000' ? '2 tubetes 1:100.000' : '4 tubetes 1:200.000';
      alerts.push({ severity: 'moderate',
        text: `Hipertensão: verificar PA antes. Limitar epinefrina a 0,04 mg (máx. ${lim}).` });
    }

    if (gh.heartDisease || gh.arrhythmia || gh.pacemaker || gh.congestiveHeart || gh.heartAttack) {
      const lim = anesthetic.vcConc === '1:100.000' ? '2 tubetes 1:100.000' : '4 tubetes 1:200.000';
      alerts.push({ severity: 'moderate',
        text: `Doença cardíaca/arritmia: aspirar antes de injetar. Injeção lenta (60 seg/tubete). Limitar a 0,04 mg (máx. ${lim}).` });
    }

    if (gh.anginaPectoris) {
      alerts.push({ severity: 'moderate',
        text: 'Angina: epinefrina aumenta demanda miocárdica de O₂. Limitar a 0,04 mg. Ter nitroglicerina disponível.' });
    }

    if (gh.thyroidProblem && matchesDrug(med, ['levothyroxine', 'propylthiouracil'])) {
      alerts.push({ severity: 'low',
        text: 'Tireoide: verificar controle. Em eutireoidismo controlado a dose padrão é segura.' });
    }

    if (gh.diabetes || matchesDrug(med, ['insulin', 'metformin', 'glyburide', 'gliclazide', 'sitagliptin', 'empagliflozin'])) {
      alerts.push({ severity: 'low',
        text: 'Diabetes: epinefrina pode elevar glicemia transitoriamente. Usar dose mínima. Agendar pela manhã após refeição.' });
    }
  }

  // ─ Felipressina ─────────────────────────────────────────────────────────────
  if (anesthetic.vasoconstrictor === 'felypressin') {
    if (gh.pregnant === true) {
      alerts.push({ severity: 'high',
        text: 'GESTANTE: felipressina CONTRAINDICADA — pode induzir contrações uterinas e parto prematuro. Usar lidocaína + epinefrina em dose mínima.' });
    }
    if (gh.congestiveHeart) {
      alerts.push({ severity: 'moderate',
        text: 'Insuficiência cardíaca: felipressina tem efeito venoconstritor que eleva pré-carga. Usar dose mínima e monitorar.' });
    }
    if (gh.anginaPectoris) {
      alerts.push({ severity: 'moderate',
        text: 'Angina: felipressina pode causar vasoespasmo coronariano em doses elevadas. Limitar a 2 tubetes. Ter nitroglicerina.' });
    }
  }

  // ─ Prilocaína ───────────────────────────────────────────────────────────────
  if (anesthetic.base === 'prilocaine' && gh.anemia) {
    alerts.push({ severity: 'moderate',
      text: 'Anemia + prilocaína: risco de metemoglobinemia (metabólito ortotoluidina). Limitar a 3 tubetes. Preferir lidocaína ou articaína.' });
  }

  // ─ Bupivacaína ──────────────────────────────────────────────────────────────
  if (anesthetic.base === 'bupivacaine') {
    if (gh.heartDisease || gh.arrhythmia || gh.pacemaker || gh.congestiveHeart || gh.heartAttack) {
      alerts.push({ severity: 'high',
        text: 'Bupivacaína é o anestésico local mais cardiotóxico. Em cardiopatas, risco de arritmias refratárias ao tratamento. Substituir por lidocaína ou articaína.' });
    }
    if (gh.anginaPectoris) {
      alerts.push({ severity: 'moderate',
        text: 'Angina: maior cardiotoxicidade da bupivacaína. Considerar lidocaína como alternativa mais segura.' });
    }
  }

  // ─ Articaína — epilepsia ────────────────────────────────────────────────────
  if (anesthetic.base === 'articaine' && gh.epilepsy) {
    alerts.push({ severity: 'low',
      text: 'Epilepsia: articaína tem maior penetração no SNC que lidocaína (maior lipossolubilidade). Evidência clínica limitada, mas lidocaína é alternativa mais conservadora.' });
  }

  // ─ Metabissulfito (conservante) ─────────────────────────────────────────────
  if (anesthetic.preservative === 'metabisulfite') {
    if (gh.asthma) {
      alerts.push({ severity: 'high',
        text: `ASMA + METABISSULFITO: este anestésico contém metabissulfito de sódio como conservante do vasoconstritor. O sulfito pode desencadear broncoespasmo grave. CONTRAINDICADO. Substituir por mepivacaína 3% (sem vasoconstritor) ou prilocaína 3% com felipressina (ambas isentas de sulfito).` });
    }
    if (gh.breathingDifficulty && !gh.asthma) {
      alerts.push({ severity: 'moderate',
        text: 'Dificuldade respiratória + metabissulfito: risco aumentado de broncoespasmo por sensibilidade ao sulfito. Considerar mepivacaína 3% ou prilocaína com felipressina como alternativas sem sulfito. Monitorar saturação de O₂.' });
    }
    if (hasSulfiteAllergy(formData)) {
      alerts.push({ severity: 'high',
        text: 'ALERGIA A SULFITO + METABISSULFITO: este anestésico contém metabissulfito de sódio. CONTRAINDICADO. Usar exclusivamente mepivacaína 3% (sem vasoconstritor) ou prilocaína com felipressina.' });
    }
  }

  // ─ Hepatopatia — amino-amidas ────────────────────────────────────────────────
  if (gh.liverDisease || gh.cirrhosis) {
    alerts.push({ severity: 'moderate',
      text: 'Hepatopatia grave: metabolismo hepático reduzido. Reduzir dose máxima em 50% e ampliar intervalo entre consultas.' });
  }

  // ─ Nota de dose máxima de epinefrina ────────────────────────────────────────
  let maxEpiNote: string | undefined;
  if (anesthetic.vasoconstrictor === 'epinephrine' && anesthetic.epiMgPerCarpule) {
    const restricted = gh.hypertension || gh.heartDisease || gh.arrhythmia || gh.pacemaker ||
      gh.congestiveHeart || gh.heartAttack || gh.anginaPectoris ||
      matchesDrug(med, ['atenolol', 'metoprolol', 'bisoprolol', 'nebivolol',
        'propranolol', 'carvedilol', 'amitriptyline', 'nortriptyline', 'clomipramine']);
    if (restricted) {
      const maxEpi = 0.04;
      const tubetes = Math.floor(maxEpi / anesthetic.epiMgPerCarpule);
      maxEpiNote =
        `Limite de epinefrina para este paciente: 0,04 mg → máx. ${tubetes} tubete(s) de ` +
        `${anesthetic.concentration} ${anesthetic.vcConc} por consulta` +
        ` (= ${(tubetes * 1.8).toFixed(1)} mL de solução).`;
    }
  }

  // ─ Status e recomendação ─────────────────────────────────────────────────────
  sortAlerts(alerts);
  const status: EvaluationResult['status'] =
    alerts.some(a => a.severity === 'high') ? 'avoid' :
    alerts.some(a => a.severity === 'moderate') ? 'caution' : 'safe';

  const recommendation =
    status === 'avoid'
      ? 'NÃO recomendado para este paciente com base no perfil médico. Veja as alternativas indicadas acima.'
      : status === 'caution'
      ? 'Utilizável com as precauções listadas. Aspirar antes de cada injeção. Injetar lentamente (≥ 60 seg/tubete). Monitorar sinais vitais.'
      : 'Sem contraindicações ou restrições identificadas. Pode ser utilizado conforme protocolo padrão.';

  return { anesthetic, status, alerts, maxEpiNote, recommendation };
}
