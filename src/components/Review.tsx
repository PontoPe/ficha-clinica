import { FormData } from '../types/form';
import { LAST_VISIT_LABELS, DURATION_LABELS_EXPORT } from '../utils/generateSummary';
import { useScan, EditedBadge } from '../contexts/ScanContext';

interface Props {
  formData: FormData;
  onEditStep: (step: number) => void;
}

function Section({ title, step, onEdit, children, hasChanges }: {
  title: string; step: number; onEdit: (s: number) => void;
  children: React.ReactNode; hasChanges?: boolean;
}) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${hasChanges ? 'border-amber-300' : 'border-slate-100'}`}>
      <div className={`flex items-center justify-between px-5 py-3 border-b ${hasChanges ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'}`}>
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
          {hasChanges && <span className="text-[10px] font-semibold text-amber-700 bg-amber-200 px-1.5 py-0.5 rounded-full">editado</span>}
        </div>
        <button type="button" onClick={() => onEdit(step)} className="text-xs text-blue-600 hover:text-blue-800 font-medium">Editar</button>
      </div>
      <div className="px-5 py-4 space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, value, modified }: { label: string; value: React.ReactNode; modified?: boolean }) {
  if (!value && value !== false && value !== 0) return null;
  return (
    <div className={`flex gap-2 rounded-md px-1 py-0.5 -mx-1 ${modified ? 'bg-amber-50 border-l-2 border-amber-400' : ''}`}>
      <span className="text-xs text-slate-400 w-40 flex-shrink-0 pt-0.5">
        {label}{modified && <EditedBadge />}
      </span>
      <span className={`text-sm flex-1 ${modified ? 'text-amber-800 font-medium' : 'text-slate-700'}`}>{value}</span>
    </div>
  );
}

function YesNo({ value }: { value: boolean | null }) {
  if (value === null) return <span className="text-slate-400">—</span>;
  return <span className={value ? 'text-emerald-700 font-medium' : 'text-slate-500'}>{value ? 'Sim' : 'Não'}</span>;
}

const CONTACT_LABELS: Record<string, string> = { whatsapp: 'WhatsApp', email: 'E-mail', phone: 'Telefone', sms: 'SMS' };
const PRIORITY_LABELS: Record<string, string> = { low: 'Baixa', medium: 'Média', high: 'Alta' };
const EXPLAIN_LABELS: Record<string, string> = { detailed: 'Detalhadas', objective: 'Objetivas' };
const PLAN_LABELS: Record<string, string> = { complete: 'Plano completo', staged: 'Por etapas' };
const IMPROVE_LABELS: Record<string, string> = { cor: 'Cor', forma: 'Forma', alinhamento: 'Alinhamento', proporcao: 'Proporção' };
const CONCERN_LABELS: Record<string, string> = { dor: 'Dor', custo: 'Custo', tempo: 'Tempo', estetica: 'Estética', durabilidade: 'Durabilidade', previsibilidade: 'Previsibilidade' };

const CONDITIONS_LABELS: Partial<Record<keyof FormData['generalHealth'], string>> = {
  heartDisease: 'Doença cardíaca', congestiveHeart: 'Insuf. cardíaca', heartAttack: 'Infarto', anginaPectoris: 'Angina',
  hypertension: 'Hipertensão', heartMurmur: 'Sopro cardíaco', mitralValveProlapse: 'Prolapso válvula mitral',
  rheumaticFever: 'Febre reumática', congenitalHeartDefect: 'Defeito congênito cardíaco', artificialHeartValve: 'Válvula artificial',
  arrhythmia: 'Arritmia', pacemaker: 'Marca-passo', heartSurgery: 'Cirurgia cardíaca', stroke: 'AVC', aneurysm: 'Aneurisma',
  anemia: 'Anemia', hemophilia: 'Hemofilia', prolongedBleeding: 'Sangramento prolongado', leukemia: 'Leucemia', bloodTransfusion: 'Transfusão',
  epilepsy: 'Epilepsia', fainting: 'Desmaio', severeHeadaches: 'Dores de cabeça', glaucoma: 'Glaucoma', psychiatricTreatment: 'Trat. psiquiátrico',
  stomachUlcer: 'Úlcera', gastritis: 'Gastrite', hepatitis: 'Hepatite', liverDisease: 'Doença hepática', cirrhosis: 'Cirrose',
  allergicRhinitis: 'Rinite alérgica', asthma: 'Asma', tuberculosis: 'Tuberculose', breathingDifficulty: 'Dific. respiração', chronicCough: 'Tosse crônica',
  latexAllergy: 'Alergia ao látex', jointProblems: 'Prob. articulação', artificialJoints: 'Articulação artificial', herpes: 'Herpes',
  diabetes: 'Diabetes', thyroidProblem: 'Prob. tireoide',
  hivPositive: 'HIV positivo', std: 'DST', kidneyProblem: 'Prob. renal',
  smoker: 'Fumante', alcoholUse: 'Uso de álcool', drugDependency: 'Dependência química',
  tumorOrCancer: 'Tumor / Câncer', oncologicalTreatment: 'Trat. oncológico', radiotherapy: 'Radioterapia', chemotherapy: 'Quimioterapia', osteoporosis: 'Osteoporose',
};

type BoolGHKey = { [K in keyof FormData['generalHealth']]: FormData['generalHealth'][K] extends boolean ? K : never }[keyof FormData['generalHealth']];

export default function Review({ formData, onEditStep }: Props) {
  const { identification: id, mainComplaint: mc, generalHealth: gh, medications: med,
    dentalHistory: dh, oralSymptoms: os, aesthetics: ae, carePreferences: cp, consent } = formData;
  const { isModified } = useScan();
  const m = (section: keyof FormData, key: string) => isModified(section, key);
  const sectionChanged = (section: keyof FormData) =>
    (Object.keys(formData[section]) as string[]).some(k => isModified(section, k));

  const checkedConditions = (Object.keys(CONDITIONS_LABELS) as BoolGHKey[])
    .filter(k => gh[k] === true)
    .map(k => CONDITIONS_LABELS[k])
    .join(', ');

  const symptoms = [
    os.gumBleeding && 'Sangramento gengival', os.sensitivity && 'Sensibilidade',
    os.painWhenChewing && 'Dor ao mastigar', os.breakingTeeth && 'Dentes quebrando',
    os.bruxism && 'Bruxismo', os.tmjPain && 'Dor ATM', os.badBreath && 'Mau hálito',
    os.toothMobility && 'Mobilidade dentária', os.missingTeeth && 'Dentes ausentes',
  ].filter(Boolean).join(', ');

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Revisão das Respostas</h2>
        <p className="text-sm text-slate-500">Confira tudo antes de gerar o resumo para o dentista.</p>
      </div>

      <Section title="Identificação" step={0} onEdit={onEditStep} hasChanges={sectionChanged('identification')}>
        <Row label="Nome" value={id.fullName} modified={m('identification','fullName')} />
        <Row label="Nascimento" value={id.birthDate ? new Date(id.birthDate + 'T12:00:00').toLocaleDateString('pt-BR') : ''} modified={m('identification','birthDate')} />
        <Row label="Profissão" value={id.profession} modified={m('identification','profession')} />
        <Row label="Telefone" value={id.phone} modified={m('identification','phone')} />
        <Row label="E-mail" value={id.email} modified={m('identification','email')} />
        <Row label="Contato preferido" value={id.preferredContact ? CONTACT_LABELS[id.preferredContact] : ''} modified={m('identification','preferredContact')} />
      </Section>

      <Section title="Queixa Principal" step={1} onEdit={onEditStep} hasChanges={sectionChanged('mainComplaint')}>
        <Row label="Motivo" value={mc.motivation} modified={m('mainComplaint','motivation')} />
        <Row label="Duração" value={mc.duration ? DURATION_LABELS_EXPORT[mc.duration] : ''} modified={m('mainComplaint','duration')} />
        <Row label="Dor" value={<YesNo value={mc.hasPain} />} modified={m('mainComplaint','hasPain')} />
        <Row label="Incômodo estético" value={<YesNo value={mc.hasAestheticConcern} />} modified={m('mainComplaint','hasAestheticConcern')} />
        <Row label="Dific. mastigar" value={<YesNo value={mc.hasMasticationDifficulty} />} modified={m('mainComplaint','hasMasticationDifficulty')} />
        <Row label="Expectativa" value={mc.expectations} modified={m('mainComplaint','expectations')} />
      </Section>

      <Section title="Histórico Médico" step={2} onEdit={onEditStep} hasChanges={sectionChanged('generalHealth')}>
        <Row label="Condições marcadas" value={checkedConditions || 'Nenhuma'} />
        <Row label="Sob cuidados médicos" value={<YesNo value={gh.underMedicalCare} />} modified={m('generalHealth','underMedicalCare')} />
        <Row label="Cortisona (12 meses)" value={<YesNo value={gh.cortisoneLast12Months} />} modified={m('generalHealth','cortisoneLast12Months')} />
        <Row label="Reação a anestesia" value={<YesNo value={gh.reactionToAnesthesia} />} modified={m('generalHealth','reactionToAnesthesia')} />
        {gh.anesthesiaDetails && <Row label="Detalhes anestesia" value={gh.anesthesiaDetails} modified={m('generalHealth','anesthesiaDetails')} />}
        <Row label="Cirurgia prévia" value={<YesNo value={gh.priorSurgery} />} modified={m('generalHealth','priorSurgery')} />
        {gh.surgeryDetails && <Row label="Detalhes cirurgia" value={gh.surgeryDetails} modified={m('generalHealth','surgeryDetails')} />}
        <Row label="Hospitalização prévia" value={<YesNo value={gh.everHospitalized} />} modified={m('generalHealth','everHospitalized')} />
        <Row label="Dor no peito ao esforço" value={<YesNo value={gh.chestPainOnExertion} />} modified={m('generalHealth','chestPainOnExertion')} />
        <Row label="Calcanhares incham" value={<YesNo value={gh.ankleSwelling} />} modified={m('generalHealth','ankleSwelling')} />
        <Row label="≥2 travesseiros" value={<YesNo value={gh.sleepWithMultiplePillows} />} modified={m('generalHealth','sleepWithMultiplePillows')} />
        <Row label="Gestante" value={<YesNo value={gh.pregnant} />} modified={m('generalHealth','pregnant')} />
        {gh.observations && <Row label="Observações" value={gh.observations} modified={m('generalHealth','observations')} />}
      </Section>

      <Section title="Medicamentos e Alergias" step={3} onEdit={onEditStep} hasChanges={sectionChanged('medications')}>
        <Row label="Usa medicamentos?" value={<YesNo value={med.takesMedications} />} modified={m('medications','takesMedications')} />
        {med.takesMedications && <Row label="Quais" value={med.medicationsList} modified={m('medications','medicationsList')} />}
        <Row label="Possui alergias?" value={<YesNo value={med.hasAllergies} />} modified={m('medications','hasAllergies')} />
        {med.hasAllergies && <Row label="Quais" value={med.allergiesList} modified={m('medications','allergiesList')} />}
      </Section>

      <Section title="Histórico Odontológico" step={4} onEdit={onEditStep} hasChanges={sectionChanged('dentalHistory')}>
        <Row label="Última consulta" value={dh.lastVisit ? LAST_VISIT_LABELS[dh.lastVisit] : ''} modified={m('dentalHistory','lastVisit')} />
        <Row label="Implantes" value={<YesNo value={dh.hasImplants} />} modified={m('dentalHistory','hasImplants')} />
        <Row label="Coroas / facetas" value={<YesNo value={dh.hasCrownsOrVeneers} />} modified={m('dentalHistory','hasCrownsOrVeneers')} />
        <Row label="Trat. periodontal" value={<YesNo value={dh.hasPeriodontalTreatment} />} modified={m('dentalHistory','hasPeriodontalTreatment')} />
        <Row label="Ortodontia" value={<YesNo value={dh.hasOrthodontics} />} modified={m('dentalHistory','hasOrthodontics')} />
        <Row label="Exp. negativa" value={<YesNo value={dh.hadBadExperience} />} modified={m('dentalHistory','hadBadExperience')} />
        {dh.hadBadExperience && dh.badExperienceDescription && <Row label="Descrição" value={dh.badExperienceDescription} modified={m('dentalHistory','badExperienceDescription')} />}
      </Section>

      <Section title="Sintomas Bucais" step={5} onEdit={onEditStep} hasChanges={sectionChanged('oralSymptoms')}>
        <Row label="Sintomas" value={symptoms || 'Nenhum relatado'} />
      </Section>

      <Section title="Estética e Expectativas" step={6} onEdit={onEditStep} hasChanges={sectionChanged('aesthetics')}>
        <Row label="Satisfeito(a)?" value={<YesNo value={ae.satisfiedWithSmile} />} modified={m('aesthetics','satisfiedWithSmile')} />
        {ae.wantsToImprove.length > 0 && <Row label="Quer melhorar" value={ae.wantsToImprove.map(v => IMPROVE_LABELS[v] || v).join(', ')} modified={m('aesthetics','wantsToImprove')} />}
        {ae.mainConcern && <Row label="Principal incômodo" value={ae.mainConcern} modified={m('aesthetics','mainConcern')} />}
        {ae.priorityLevel && <Row label="Prioridade" value={PRIORITY_LABELS[ae.priorityLevel]} modified={m('aesthetics','priorityLevel')} />}
      </Section>

      <Section title="Preferências de Atendimento" step={7} onEdit={onEditStep} hasChanges={sectionChanged('carePreferences')}>
        <Row label="Explicações" value={cp.prefersDetailedExplanations ? EXPLAIN_LABELS[cp.prefersDetailedExplanations] : ''} modified={m('carePreferences','prefersDetailedExplanations')} />
        <Row label="Medo de tratamento" value={<YesNo value={cp.fearsTreatment} />} modified={m('carePreferences','fearsTreatment')} />
        {cp.mainConcerns.length > 0 && <Row label="Preocupações" value={cp.mainConcerns.map(v => CONCERN_LABELS[v] || v).join(', ')} modified={m('carePreferences','mainConcerns')} />}
        <Row label="Plano de trat." value={cp.prefersTreatmentPlan ? PLAN_LABELS[cp.prefersTreatmentPlan] : ''} modified={m('carePreferences','prefersTreatmentPlan')} />
      </Section>

      <Section title="Consentimento" step={8} onEdit={onEditStep} hasChanges={sectionChanged('consent')}>
        <Row label="Autorização" value={consent.agreed ? '✓ Autorizado' : '✗ Não autorizado'} modified={m('consent','agreed')} />
      </Section>
    </div>
  );
}
