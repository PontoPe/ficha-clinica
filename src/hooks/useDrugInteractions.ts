import { useEffect, useState } from 'react';
import { FormData } from '../types/form';
import { lookupDrug, checkInteractions, lookupDrugClass, suggestDrugName, DrugInteraction, RxDrug } from '../services/rxnav';
import { parseMedicationNames } from '../utils/parseMedications';
import { getLocalInteractions } from '../utils/localInteractions';
import { getMedicationEntries } from '../utils/medicationDatabase';

// ── Mapa ATC code prefix → nota odontológica genérica ─────────────────────────
// Cobre os principais grupos terapêuticos não catalogados localmente.
const ATC_DENTAL_NOTES: Array<{ prefix: string; note: string }> = [
  { prefix: 'L01',  note: 'Antineoplástico — confirmar status do tratamento (ativo/concluído). Xerostomia frequente; risco de mucosite. Verificar contagem de neutrófilos antes de cirurgias. Evitar extrações durante quimioterapia ativa.' },
  { prefix: 'L02',  note: 'Terapia endócrina oncológica — sem restrição específica ao atendimento odontológico de rotina. Verificar xerostomia e saúde periodontal.' },
  { prefix: 'L04',  note: 'Imunossupressor — risco aumentado de infecção e cicatrização lenta. Verificar contagem de células com médico antes de cirurgias. Profilaxia antibiótica pode ser necessária.' },
  { prefix: 'M05B', note: 'Bisfosfonato — risco de Osteonecrose de Mandíbula (MRONJ) em procedimentos invasivos. Avaliar custo-benefício para extrações e implantes. Considerar encaminhamento para buco-maxilo.' },
  { prefix: 'M05',  note: 'Agente para distúrbio ósseo — consultar interação específica com o médico antes de procedimentos cirúrgicos.' },
  { prefix: 'N06A', note: 'Antidepressivo — xerostomia frequente; aumenta risco de cárie. Verificar interação com epinefrina (ADT) e com AINEs (ISRSs). Sialorreia ou bruxismo possíveis.' },
  { prefix: 'N06',  note: 'Psicotrópico — xerostomia possível. Verificar interação com anestésicos locais e sedação.' },
  { prefix: 'N05',  note: 'Ansiolítico/antipsicótico — xerostomia frequente. Potencializa sedação; ajustar dose se sedação consciente. Bruxismo possível (antipsicóticos).' },
  { prefix: 'N03',  note: 'Anticonvulsivante — hiperplasia gengival possível (fenitoína, ciclosporina, BCC). Verificar nível sérico estável antes de cirurgias; risco de sangramento com valproato.' },
  { prefix: 'B01',  note: 'Anticoagulante/antiagregante — risco de sangramento prolongado. Verificar INR (warfarina < 3,5 para procedimentos ambulatoriais). Não suspender sem orientação médica; usar hemostasia local.' },
  { prefix: 'C01',  note: 'Cardíaco — monitorar PA e FC. Cautela com epinefrina. Manter paciente semi-reclinado.' },
  { prefix: 'C02',  note: 'Anti-hipertensivo — verificar PA antes. Hipotensão postural possível.' },
  { prefix: 'C03',  note: 'Diurético — hipotensão postural possível; reclinar gradualmente. Xerostomia possível.' },
  { prefix: 'C07',  note: 'Beta-bloqueador — epinefrina: cautela (non-seletivos contraindicados). Monitorar PA/FC.' },
  { prefix: 'C08',  note: 'Bloqueador de canal de cálcio — hiperplasia gengival possível. Hipotensão postural.' },
  { prefix: 'C09',  note: 'SRAA (IECA/BRA) — tosse seca (IECA); AINEs reduzem efeito. Preferir paracetamol.' },
  { prefix: 'A02',  note: 'Antiácido/IBP — sem restrição específica. Observar náuseas em posição supina.' },
  { prefix: 'A10',  note: 'Antidiabético — epinefrina pode elevar glicemia. Agendar pela manhã após refeição. Reconhecer sinais de hipoglicemia.' },
  { prefix: 'H03',  note: 'Hormônio tireoidiano — em eutireoidismo controlado sem restrição específica. Verificar controle com o médico.' },
  { prefix: 'J01',  note: 'Antibiótico — atenção a resistência bacteriana e interação com antibióticos odontológicos (evitar duplicação de classe).' },
  { prefix: 'R03',  note: 'Broncodilatador/corticoide inalatório — confirmar disponibilidade de broncodilatador de resgate na consulta. Candidose oral possível com corticoide inalatório.' },
  { prefix: 'R06',  note: 'Anti-histamínico — xerostomia frequente; risco de cárie aumentado. Sedação possível com H1 de primeira geração.' },
  { prefix: 'S01E', note: 'Análogo de prostaglandina (glaucoma) — sem restrição ao atendimento odontológico.' },
  { prefix: 'G03',  note: 'Hormônio sexual — monitorar condição gengival (estrogênios podem exacerbar gengivite). Anticoncepcionais podem reduzir eficácia de antibióticos (orientar paciente).' },
];

function atcDentalNote(classId: string): string {
  const id = classId.toUpperCase();
  for (const { prefix, note } of ATC_DENTAL_NOTES) {
    if (id.startsWith(prefix)) return note;
  }
  return 'Classe obtida automaticamente via RxNorm. Verificar interações e contraindicações odontológicas específicas.';
}

// Fármacos odontológicos mais comuns — verificados contra medicamentos do paciente via RxNav
const DENTAL_DRUGS: { en: string; pt: string }[] = [
  { en: 'epinephrine', pt: 'Epinefrina (vasoconstritor)' },
  { en: 'lidocaine', pt: 'Lidocaína' },
  { en: 'amoxicillin', pt: 'Amoxicilina' },
  { en: 'ibuprofen', pt: 'Ibuprofeno' },
  { en: 'clindamycin', pt: 'Clindamicina' },
  { en: 'metronidazole', pt: 'Metronidazol' },
  { en: 'diclofenac', pt: 'Diclofenaco' },
];

export type InteractionStatus = 'idle' | 'loading' | 'done';

export interface EnrichedMedInfo {
  fn: string;                         // Classe terapêutica (ATC)
  care: string;                       // Nota odontológica gerada a partir da classe ATC
  classId: string;                    // Código ATC, e.g. "L01XE07"
  source: 'rxnorm' | 'anvisa-brand';  // Origem do enriquecimento
  /** Princípio ativo (INN inglês) resolvido a partir da marca comercial, ex.: "clomiphene" */
  resolvedBrand?: string;
}

export interface InteractionState {
  status: InteractionStatus;
  interactions: DrugInteraction[];        // local (imediatas) + RxNav (quando disponível)
  rxnavPending: boolean;                  // RxNav ainda carregando
  rxnavError: boolean;                    // RxNav falhou (mas local OK)
  onlineDisabled: boolean;                // consulta RxNav pulada (consentimento off)
  patientDrugs: RxDrug[];
  dentalDrugsFound: string[];
  notFound: string[];                     // Não encontrados em nenhuma fonte
  enrichedMeds: Record<string, EnrichedMedInfo>; // originalName → info automática
  suggestions: Record<string, string[]>;  // originalName → nomes sugeridos pelo spell-check
}

const EMPTY: InteractionState = {
  status: 'idle',
  interactions: [],
  rxnavPending: false,
  rxnavError: false,
  onlineDisabled: false,
  patientDrugs: [],
  dentalDrugsFound: [],
  notFound: [],
  enrichedMeds: {},
  suggestions: {},
};

export function useDrugInteractions(formData: FormData, allowOnline: boolean): InteractionState {
  const [state, setState] = useState<InteractionState>(EMPTY);

  const { medications } = formData;
  const active = medications.takesMedications === true;
  const text = medications.medicationsList;

  useEffect(() => {
    if (!active || !text.trim()) {
      setState(EMPTY);
      return;
    }

    let cancelled = false;

    async function run() {
      // 1. Parseia nomes
      const names = parseMedicationNames(text);
      if (names.length === 0) {
        setState(EMPTY);
        return;
      }

      // 2. Interações locais (síncronas) — mostradas imediatamente
      const localInts = getLocalInteractions(names);
      // Identifica quais medicamentos NÃO estão no catálogo local
      const localEntries = getMedicationEntries(text);
      const uncataloguedNames = localEntries
        .filter(e => e.info === null)
        .map(e => e.original);

      // Sem consentimento online: usa APENAS a base clínica local.
      // Nenhum nome de medicamento sai do dispositivo.
      if (!allowOnline) {
        setState({
          status: 'done',
          interactions: localInts,
          rxnavPending: false,
          rxnavError: false,
          onlineDisabled: true,
          patientDrugs: [],
          dentalDrugsFound: [],
          notFound: uncataloguedNames,
          enrichedMeds: {},
          suggestions: {},
        });
        return;
      }

      setState({
        status: 'loading',
        interactions: localInts,
        rxnavPending: true,
        rxnavError: false,
        onlineDisabled: false,
        patientDrugs: [],
        dentalDrugsFound: [],
        notFound: [],
        enrichedMeds: {},
        suggestions: {},
      });

      // 3. RxNav em paralelo
      try {
        const [patientResults, dentalResults] = await Promise.all([
          Promise.all(names.map(lookupDrug)),
          Promise.all(DENTAL_DRUGS.map(d => lookupDrug(d.en))),
        ]);

        if (cancelled) return;

        const notFoundResults = patientResults.filter(d => !d.found);
        const notFound = notFoundResults.map(d => d.originalName);
        const dentalDrugsFound = dentalResults
          .filter(d => d.found)
          .map(d => DENTAL_DRUGS.find(x => x.en === d.lookupName)?.pt ?? d.lookupName);

        const allRxcuis = [...patientResults, ...dentalResults]
          .filter(d => d.rxcui !== null)
          .map(d => d.rxcui as string);

        // 4. Interações via RxNav
        let apiInts: DrugInteraction[] = [];
        if (allRxcuis.length >= 2) {
          apiInts = await checkInteractions(allRxcuis);
        }

        if (cancelled) return;

        // 5. Enriquecer medicamentos não catalogados localmente que foram encontrados no RxNorm
        const enrichedMeds: Record<string, EnrichedMedInfo> = {};
        const suggestions: Record<string, string[]> = {};

        const enrichPromises = patientResults
          .filter(d => uncataloguedNames.includes(d.originalName))
          .map(async d => {
            if (d.rxcui) {
              // Encontrado no RxNorm → buscar classe ATC
              const classInfo = await lookupDrugClass(d.rxcui);
              if (classInfo && !cancelled) {
                enrichedMeds[d.originalName] = {
                  fn: classInfo.className,
                  care: atcDentalNote(classInfo.classId),
                  classId: classInfo.classId,
                  source: d.resolvedBrand ? 'anvisa-brand' : 'rxnorm',
                  resolvedBrand: d.resolvedBrand,
                };
              }
            } else {
              // Não encontrado no RxNorm
              if (d.resolvedBrand) {
                // Marca conhecida mas INN não encontrado no RxNorm (drug rara / fora do escopo)
                // Registra como marca resolvida sem classe ATC
                enrichedMeds[d.originalName] = {
                  fn: `Princípio ativo: ${d.resolvedBrand}`,
                  care: 'Medicamento identificado via ANVISA. Verifique interações específicas e cuidados odontológicos na bula.',
                  classId: '',
                  source: 'anvisa-brand',
                  resolvedBrand: d.resolvedBrand,
                };
              } else {
                // Completamente desconhecido → sugerir ortografia
                const sugg = await suggestDrugName(d.lookupName);
                if (sugg.length && !cancelled) {
                  suggestions[d.originalName] = sugg.slice(0, 3);
                }
              }
            }
          });

        await Promise.all(enrichPromises);
        if (cancelled) return;

        // 6. Merge interações: local primeiro, depois RxNav (sem duplicatas)
        const seenDesc = new Set(localInts.map(i => i.description.slice(0, 60)));
        const newApiInts = apiInts.filter(i => !seenDesc.has(i.description.slice(0, 60)));
        const allInts = [...localInts, ...newApiInts];
        const order: Record<string, number> = { high: 0, moderate: 1, low: 2, unknown: 3 };
        allInts.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3));

        setState({
          status: 'done',
          interactions: allInts,
          rxnavPending: false,
          rxnavError: false,
          onlineDisabled: false,
          patientDrugs: patientResults,
          dentalDrugsFound,
          notFound,
          enrichedMeds,
          suggestions,
        });
      } catch {
        if (!cancelled) {
          // RxNav falhou — mantém interações locais e sinaliza erro
          setState(s => ({ ...s, status: 'done', rxnavPending: false, rxnavError: true }));
        }
      }
    }

    run();
    return () => { cancelled = true; };
  }, [active, text, allowOnline]);

  return state;
}
