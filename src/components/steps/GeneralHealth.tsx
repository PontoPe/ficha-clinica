import { useState } from 'react';
import YesNoToggle from '../ui/YesNoToggle';
import { GeneralHealth as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

type BoolKey = { [K in keyof T]: T[K] extends boolean ? K : never }[keyof T];

// ── Categorias e condições ────────────────────────────────────────────────────
const CATEGORIES = [
  {
    id: 'cardiovascular', label: '1. Cardiovascular', color: 'red',
    conditions: [
      { key: 'heartDisease', label: 'Doença cardíaca' },
      { key: 'congestiveHeart', label: 'Insuficiência cardíaca congestiva' },
      { key: 'heartAttack', label: 'Infarto do miocárdio' },
      { key: 'anginaPectoris', label: 'Angina pectoris (dor no peito)' },
      { key: 'hypertension', label: 'Hipertensão (pressão alta)' },
      { key: 'heartMurmur', label: 'Sopro cardíaco' },
      { key: 'mitralValveProlapse', label: 'Prolapso da válvula mitral' },
      { key: 'rheumaticFever', label: 'Febre reumática' },
      { key: 'congenitalHeartDefect', label: 'Defeito congênito do coração' },
      { key: 'artificialHeartValve', label: 'Válvula cardíaca artificial' },
      { key: 'arrhythmia', label: 'Arritmia' },
      { key: 'pacemaker', label: 'Marca-passo ou desfibrilador' },
      { key: 'heartSurgery', label: 'Cirurgia ou transplante cardíaco' },
      { key: 'stroke', label: 'AVC (Acidente Vascular Cerebral)' },
      { key: 'aneurysm', label: 'Aneurisma' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'hematological', label: '2. Hematológico', color: 'rose',
    conditions: [
      { key: 'anemia', label: 'Anemia' },
      { key: 'hemophilia', label: 'Hemofilia' },
      { key: 'prolongedBleeding', label: 'Tendência de sangramento prolongado' },
      { key: 'leukemia', label: 'Leucemia' },
      { key: 'bloodTransfusion', label: 'Transfusão sanguínea (prévia)' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'neural', label: '3. Neural e Sensorial', color: 'purple',
    conditions: [
      { key: 'epilepsy', label: 'Epilepsia ou convulsão' },
      { key: 'fainting', label: 'Desmaio ou dificuldade de falar' },
      { key: 'severeHeadaches', label: 'Dores de cabeça severas frequentes' },
      { key: 'glaucoma', label: 'Glaucoma' },
      { key: 'psychiatricTreatment', label: 'Tratamento psiquiátrico' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'gastrointestinal', label: '4. Gastrointestinal', color: 'amber',
    conditions: [
      { key: 'stomachUlcer', label: 'Úlcera estomacal ou intestinal' },
      { key: 'gastritis', label: 'Gastrite' },
      { key: 'reflux', label: 'Refluxo gastroesofágico (DRGE)' },
      { key: 'hepatitis', label: 'Hepatite' },
      { key: 'liverDisease', label: 'Doenças do fígado' },
      { key: 'cirrhosis', label: 'Cirrose' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'respiratory', label: '5. Respiratório', color: 'sky',
    conditions: [
      { key: 'asthma', label: 'Asma' },
      { key: 'allergicRhinitis', label: 'Rinite alérgica' },
      { key: 'tuberculosis', label: 'Tuberculose' },
      { key: 'chronicCough', label: 'Tosse crônica / Enfisema' },
      { key: 'breathingDifficulty', label: 'Dificuldade de respiração' },
      { key: 'oralBreather', label: 'Respirador oral (respira pela boca)' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'dermatological', label: '6. Dermatológico / Músculo-esqueletal', color: 'green',
    conditions: [
      { key: 'latexAllergy', label: 'Alergia ao látex' },
      { key: 'jointProblems', label: 'Problemas de articulação' },
      { key: 'artificialJoints', label: 'Articulações artificiais (prótese)' },
      { key: 'herpes', label: 'Herpes' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'endocrine', label: '7. Endócrinas', color: 'orange',
    conditions: [
      { key: 'diabetes', label: 'Diabetes' },
      { key: 'thyroidProblem', label: 'Problema de tireoide' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'urinary', label: '8. Urinário / DST', color: 'slate',
    conditions: [
      { key: 'kidneyProblem', label: 'Problema renal ou de bexiga' },
      { key: 'hivPositive', label: 'HIV positivo' },
      { key: 'std', label: 'Doença sexualmente transmissível (DST)' },
    ] as { key: BoolKey; label: string }[],
  },
  {
    id: 'other', label: '9. Outras Condições', color: 'gray',
    conditions: [
      { key: 'osteoporosis', label: 'Osteoporose' },
      { key: 'tumorOrCancer', label: 'Tumor ou câncer' },
      { key: 'oncologicalTreatment', label: 'Em tratamento oncológico' },
      { key: 'radiotherapy', label: 'Radioterapia (atual ou prévia)' },
      { key: 'chemotherapy', label: 'Quimioterapia (atual ou prévia)' },
      { key: 'smoker', label: 'Fumante' },
      { key: 'alcoholUse', label: 'Uso de álcool' },
      { key: 'drugDependency', label: 'Dependência de álcool ou droga' },
    ] as { key: BoolKey; label: string }[],
  },
] as const;

const colorHeader: Record<string, string> = {
  red: 'bg-red-50 border-red-200 text-red-800',
  rose: 'bg-rose-50 border-rose-200 text-rose-800',
  purple: 'bg-purple-50 border-purple-200 text-purple-800',
  amber: 'bg-amber-50 border-amber-200 text-amber-800',
  sky: 'bg-sky-50 border-sky-200 text-sky-800',
  green: 'bg-green-50 border-green-200 text-green-800',
  orange: 'bg-orange-50 border-orange-200 text-orange-800',
  slate: 'bg-slate-100 border-slate-300 text-slate-700',
  gray: 'bg-gray-50 border-gray-200 text-gray-700',
};

const colorBadge: Record<string, string> = {
  red: 'bg-red-100 text-red-700',
  rose: 'bg-rose-100 text-rose-700',
  purple: 'bg-purple-100 text-purple-700',
  amber: 'bg-amber-100 text-amber-700',
  sky: 'bg-sky-100 text-sky-700',
  green: 'bg-green-100 text-green-700',
  orange: 'bg-orange-100 text-orange-700',
  slate: 'bg-slate-200 text-slate-700',
  gray: 'bg-gray-100 text-gray-700',
};

function CheckItem({ label, checked, onToggle, modified }: {
  label: string; checked: boolean; onToggle: () => void; modified?: boolean;
}) {
  return (
    <label className={`flex items-start gap-2.5 cursor-pointer group py-1 px-1 rounded transition-colors ${
      modified ? 'bg-amber-50 hover:bg-amber-100 border-l-2 border-amber-400 pl-1.5' : 'hover:bg-slate-50'
    }`}>
      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
        checked ? 'bg-blue-600 border-blue-600' : 'border-slate-300 group-hover:border-blue-400'
      }`}>
        {checked && (
          <svg viewBox="0 0 10 10" fill="none" className="w-2.5 h-2.5">
            <path d="M1.5 5l2.5 2.5 4.5-4.5" stroke="white" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <span className="text-sm text-slate-700 leading-snug">
        {label}{modified && <EditedBadge />}
      </span>
      <input type="checkbox" checked={checked} onChange={onToggle} className="sr-only" />
    </label>
  );
}

function YN({ label, value, onChange, modified }: {
  label: string; value: boolean | null; onChange: (v: boolean) => void; modified?: boolean;
}) {
  return (
    <div className={`flex items-start justify-between gap-3 py-2 rounded px-1 -mx-1 ${
      modified ? 'bg-amber-50 border-l-2 border-amber-400 pl-2 ml-0' : ''
    }`}>
      <span className="text-sm text-slate-700 flex-1 leading-snug">
        {label}{modified && <EditedBadge />}
      </span>
      <YesNoToggle value={value} onChange={onChange} />
    </div>
  );
}

const detailInputCls = 'w-full mt-1 mb-2 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function GeneralHealth({ data, onChange }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { isModified } = useScan();
  const mi = (k: string) => isModified('generalHealth', k);

  const toggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleCondition = (key: BoolKey) =>
    onChange({ [key]: !data[key] } as Partial<T>);

  const countChecked = (keys: readonly { key: BoolKey }[]) =>
    keys.filter(c => data[c.key]).length;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Histórico Médico</h2>
        <p className="text-sm text-slate-500">
          Marque qualquer condição que você tenha ou já tenha tido. Clique na categoria para expandir.
        </p>
      </div>

      {/* Categorias expansíveis */}
      <div className="space-y-2">
        {CATEGORIES.map(cat => {
          const checked = countChecked(cat.conditions);
          const isOpen = expanded.has(cat.id) || checked > 0;
          return (
            <div key={cat.id} className={`rounded-xl border overflow-hidden ${colorHeader[cat.color].split(' ')[1]}`}>
              <button type="button" onClick={() => toggle(cat.id)}
                className={`w-full flex items-center justify-between px-4 py-3 border-b ${colorHeader[cat.color]} transition-colors`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{cat.label}</span>
                  {checked > 0 && (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${colorBadge[cat.color]}`}>
                      {checked}
                    </span>
                  )}
                </div>
                <svg viewBox="0 0 16 16" fill="none" className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                  <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {isOpen && (
                <div className="bg-white px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                  {cat.conditions.map(c => (
                    <CheckItem key={c.key} label={c.label} checked={data[c.key]}
                      onToggle={() => toggleCondition(c.key)} modified={mi(c.key)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Perguntas específicas Sim/Não */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-1">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Perguntas específicas</h3>
        <YN label="Está sob cuidados de algum médico atualmente?"
          value={data.underMedicalCare} onChange={v => onChange({ underMedicalCare: v })} modified={mi('underMedicalCare')} />
        <YN label="Tomou cortisona ou outro esteroide nos últimos 12 meses?"
          value={data.cortisoneLast12Months} onChange={v => onChange({ cortisoneLast12Months: v })} modified={mi('cortisoneLast12Months')} />
        <YN label="Já teve reação a anestesia odontológica ou geral?"
          value={data.reactionToAnesthesia} onChange={v => onChange({ reactionToAnesthesia: v })} modified={mi('reactionToAnesthesia')} />
        {data.reactionToAnesthesia && (
          <input type="text" value={data.anesthesiaDetails}
            onChange={e => onChange({ anesthesiaDetails: e.target.value })}
            placeholder="Descreva a reação..."
            className={`${detailInputCls} ${mi('anesthesiaDetails') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        )}
        <YN label="Já fez alguma cirurgia ou operação?"
          value={data.priorSurgery} onChange={v => onChange({ priorSurgery: v })} modified={mi('priorSurgery')} />
        {data.priorSurgery && (
          <input type="text" value={data.surgeryDetails}
            onChange={e => onChange({ surgeryDetails: e.target.value })}
            placeholder="Qual cirurgia e se houve complicações?"
            className={`${detailInputCls} ${mi('surgeryDetails') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        )}
        <YN label="Já esteve hospitalizado?"
          value={data.everHospitalized} onChange={v => onChange({ everHospitalized: v })} modified={mi('everHospitalized')} />
        {data.everHospitalized && (
          <input type="date" value={data.lastHospitalizationDate}
            onChange={e => onChange({ lastHospitalizationDate: e.target.value })}
            max={new Date().toISOString().split('T')[0]}
            className={`${detailInputCls} ${mi('lastHospitalizationDate') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        )}
        <YN label="Ao subir escadas ou caminhar, precisa parar por dor no peito ou cansaço?"
          value={data.chestPainOnExertion} onChange={v => onChange({ chestPainOnExertion: v })} modified={mi('chestPainOnExertion')} />
        <YN label="Seus calcanhares incham durante o dia?"
          value={data.ankleSwelling} onChange={v => onChange({ ankleSwelling: v })} modified={mi('ankleSwelling')} />
        <YN label="Dorme com 2 ou mais travesseiros?"
          value={data.sleepWithMultiplePillows} onChange={v => onChange({ sleepWithMultiplePillows: v })} modified={mi('sleepWithMultiplePillows')} />
        <YN label="Perdeu mais de 5 kg intencionalmente no último ano?"
          value={data.intentionalWeightLoss} onChange={v => onChange({ intentionalWeightLoss: v })} modified={mi('intentionalWeightLoss')} />
        <YN label="Está grávida?"
          value={data.pregnant} onChange={v => onChange({ pregnant: v })} modified={mi('pregnant')} />
      </div>

      {/* Observações livres */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Observações adicionais{mi('observations') && <EditedBadge />}
        </label>
        <p className="text-xs text-slate-400 mb-2">
          Alguma condição não listada acima, informação relevante ou detalhe que o dentista deva saber?
        </p>
        <textarea rows={3} value={data.observations}
          onChange={e => onChange({ observations: e.target.value })}
          placeholder="Escreva livremente..."
          className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
            mi('observations') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'
          }`} />
      </div>
    </div>
  );
}
