import { DrugInteraction } from '../services/rxnav';
import { toEnglish } from '../services/rxnav';

// ── Base clínica de interações relevantes para odontologia ───────────────────
// Cada alerta mapeia nomes em inglês (lowercase) → consideração clínica
interface DentalAlert {
  drugs: string[];     // nomes em inglês (lowercase), correspondem ao PT_EN
  target: string;      // situação ou fármaco odontológico em PT
  severity: 'high' | 'moderate' | 'low';
  description: string; // nota clínica objetiva para o dentista
}

const ALERTS: DentalAlert[] = [
  // ── Alta severidade ─────────────────────────────────────────────────────────
  {
    drugs: ['warfarin', 'acenocoumarol'],
    target: 'Procedimentos invasivos / Antibióticos',
    severity: 'high',
    description:
      'Anticoagulante cumarínico: alto risco de sangramento. Verificar INR recente (ideal ≤ 3,5). ' +
      'Não suspender sem avaliação médica. Metronidazol e amoxicilina elevam o INR — usar com cautela. ' +
      'Hemostasia local reforçada (sutura, esponja hemostática, ácido tranexâmico tópico).',
  },
  {
    drugs: ['rivaroxaban', 'apixaban', 'dabigatran'],
    target: 'Procedimentos invasivos',
    severity: 'high',
    description:
      'Anticoagulante oral direto (NOAC/DOAC): risco significativo de sangramento em extrações e cirurgias. ' +
      'Não suspender unilateralmente — avaliar com médico prescritor. ' +
      'Procedimentos de baixo risco podem ser realizados sem suspensão com hemostasia rigorosa.',
  },
  {
    drugs: ['aspirin', 'clopidogrel', 'ticagrelor', 'prasugrel'],
    target: 'Procedimentos invasivos',
    severity: 'high',
    description:
      'Antiagregante plaquetário: NÃO suspender sem autorização cardiológica ' +
      '(risco de trombose coronária). Hemostasia local reforçada obrigatória. ' +
      'AAS em dose antiagregante (<300 mg) tem risco menor que terapia dupla.',
  },
  {
    drugs: ['alendronate', 'risedronate', 'ibandronate', 'zoledronic acid'],
    target: 'Extrações / Implantes / Cirurgias',
    severity: 'high',
    description:
      'Bisfosfonato: risco de Osteonecrose de Mandíbula Relacionada a Medicamento (MRONJ). ' +
      'Risco maior com via IV (zolendronato) e uso oncológico. ' +
      'Avaliar custo-benefício antes de procedimentos invasivos; considerar encaminhamento para buco-maxilo.',
  },
  {
    drugs: ['phenelzine', 'tranylcypromine', 'selegiline', 'moclobemide'],
    target: 'Epinefrina (vasoconstritor)',
    severity: 'high',
    description:
      'IMAO: contraindicação absoluta ao uso de epinefrina — risco de crise hipertensiva grave e fatal. ' +
      'Utilizar anestésico SEM vasoconstritor (ex.: mepivacaína 3% ou prilocaína com felipressina).',
  },
  {
    drugs: ['methotrexate', 'cyclosporine', 'tacrolimus', 'azathioprine'],
    target: 'Procedimentos / Antibióticos',
    severity: 'high',
    description:
      'Imunossupressor: risco aumentado de infecção e cicatrização comprometida. ' +
      'Antibioticoprofilaxia pode ser necessária — consultar protocolo institucional. ' +
      'Ciclosporina pode causar hiperplasia gengival em até 30% dos pacientes.',
  },

  // ── Severidade moderada ─────────────────────────────────────────────────────
  {
    drugs: ['propranolol', 'atenolol', 'metoprolol', 'carvedilol', 'bisoprolol', 'nebivolol'],
    target: 'Epinefrina (vasoconstritor)',
    severity: 'moderate',
    description:
      'Beta-bloqueador: propranolol (não-seletivo) pode causar hipertensão paradoxal com epinefrina. ' +
      'Cardioseletivos (atenolol, metoprolol) têm risco menor, mas ainda relevante. ' +
      'Limitar a 2 tubetes de anestésico 1:100.000. Monitorar pressão arterial.',
  },
  {
    drugs: [
      'losartan', 'valsartan', 'telmisartan', 'enalapril', 'captopril',
      'lisinopril', 'ramipril', 'amlodipine', 'hydrochlorothiazide', 'furosemide', 'spironolactone',
    ],
    target: 'AINEs (ibuprofeno / diclofenaco)',
    severity: 'moderate',
    description:
      'Anti-hipertensivo + AINEs: AINEs reduzem efeito anti-hipertensivo e aumentam risco de ' +
      'lesão renal aguda (especialmente IECA/BRA + AINE + diurético — "tríade perigosa"). ' +
      'Preferir paracetamol ou dipirona para analgesia pós-operatória.',
  },
  {
    drugs: ['fluoxetine', 'sertraline', 'escitalopram', 'citalopram', 'paroxetine', 'venlafaxine', 'duloxetine'],
    target: 'AINEs / Sangramento',
    severity: 'moderate',
    description:
      'ISRS/IRSN + AINEs: risco aumentado de sangramento (inibição plaquetária sinérgica). ' +
      'Preferir paracetamol como analgésico. ' +
      'Pacientes podem apresentar maior limiar de dor — ajustar dose anestésica conforme necessidade.',
  },
  {
    drugs: ['amitriptyline', 'nortriptyline', 'imipramine', 'clomipramine'],
    target: 'Epinefrina (vasoconstritor)',
    severity: 'moderate',
    description:
      'Antidepressivo tricíclico: potencializa efeitos cardiovasculares da epinefrina (taquicardia, hipertensão). ' +
      'Limitar a 2 tubetes 1:100.000. Cuidado com hipotensão postural ao reclinar e ao sentar o paciente.',
  },
  {
    drugs: ['prednisone', 'prednisolone', 'dexamethasone', 'betamethasone', 'methylprednisolone'],
    target: 'Procedimentos / Cicatrização',
    severity: 'moderate',
    description:
      'Corticoide sistêmico crônico: imunossupressão relativa, cicatrização comprometida, maior risco de infecção. ' +
      'Em uso prolongado ≥ 7,5 mg/dia de prednisona: avaliar necessidade de cobertura para crise adrenal em cirurgias.',
  },
  {
    drugs: ['phenytoin'],
    target: 'Gengiva (hiperplasia)',
    severity: 'moderate',
    description:
      'Fenitoína: causa hiperplasia gengival fibrótica em 30–50% dos pacientes. ' +
      'Controle de placa rigoroso é essencial — higiene oral prévia melhora o prognóstico. ' +
      'Monitoramento periodontal obrigatório; pode necessitar de gengivectomia.',
  },
  {
    drugs: ['lithium'],
    target: 'AINEs / Metronidazol',
    severity: 'moderate',
    description:
      'Lítio + AINEs: AINEs reduzem excreção renal de lítio → toxicidade. ' +
      'Metronidazol também eleva nível sérico do lítio. ' +
      'Preferir paracetamol; se antibiótico necessário, preferir amoxicilina.',
  },

  // ── Baixa severidade ────────────────────────────────────────────────────────
  {
    drugs: [
      'metformin', 'glyburide', 'glipizide', 'gliclazide',
      'insulin', 'sitagliptin', 'empagliflozin',
    ],
    target: 'Cicatrização / Controle glicêmico',
    severity: 'low',
    description:
      'Antidiabético: diabéticos têm cicatrização mais lenta e maior susceptibilidade a infecções. ' +
      'Infecções dentárias podem descompensar a glicemia. ' +
      'Preferir horário de atendimento pela manhã, após refeição. Orientar sobre sinais de hipoglicemia.',
  },
  {
    drugs: ['levothyroxine'],
    target: 'Epinefrina / Sedativos',
    severity: 'low',
    description:
      'Levotiroxina: hipertireoidismo não controlado pode potencializar epinefrina e aumentar FC. ' +
      'Verificar controle tireoidiano antes de procedimentos eletivos. ' +
      'Hipotireoidismo aumenta sensibilidade a sedativos e depressores do SNC.',
  },
  {
    drugs: ['carbamazepine', 'valproic acid', 'lamotrigine', 'levetiracetam'],
    target: 'Coagulação / Sedativos',
    severity: 'low',
    description:
      'Anticonvulsivante: valproato pode causar trombocitopenia e inibição plaquetária — verificar hemograma antes de procedimentos invasivos. ' +
      'Potencial interação com sedativos (benzodiazepínicos). Carbamazepina induz enzimas CYP.',
  },
  {
    drugs: ['omeprazole', 'esomeprazole', 'pantoprazole'],
    target: 'Clopidogrel (interação CYP2C19)',
    severity: 'low',
    description:
      'IBP (especialmente omeprazol e esomeprazol): reduzem atividade do clopidogrel por inibição do CYP2C19. ' +
      'Relevante se houver necessidade de prescrever IBP ao paciente que usa clopidogrel. ' +
      'Alternativa: pantoprazol tem menor interação.',
  },
];

// ── Função de verificação ────────────────────────────────────────────────────
export function getLocalInteractions(patientDrugNames: string[]): DrugInteraction[] {
  const results: DrugInteraction[] = [];
  const seen = new Set<string>();

  for (const original of patientDrugNames) {
    const en = toEnglish(original.toLowerCase().trim());

    for (const alert of ALERTS) {
      const matches = alert.drugs.some(
        d => en === d || en.startsWith(d + ' ') || d.startsWith(en),
      );

      if (matches) {
        const key = `${en}|${alert.target}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            drug1: original,
            drug2: alert.target,
            description: alert.description,
            severity: alert.severity,
            source: 'Base clínica — Odontologia',
          });
        }
      }
    }
  }

  const order: Record<string, number> = { high: 0, moderate: 1, low: 2, unknown: 3 };
  return results.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3));
}
