import { OralSymptoms as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const SYMPTOMS: { key: keyof T; label: string; detail?: string }[] = [
  { key: 'gumBleeding', label: 'Sangramento gengival', detail: 'ao escovar ou espontâneo' },
  { key: 'sensitivity', label: 'Sensibilidade dentária', detail: 'ao frio, calor ou doce' },
  { key: 'painWhenChewing', label: 'Dor ao mastigar' },
  { key: 'breakingTeeth', label: 'Dentes quebrando ou lascando' },
  { key: 'bruxism', label: 'Bruxismo ou apertamento', detail: 'ranger ou apertar os dentes' },
  { key: 'tmjPain', label: 'Dor na ATM', detail: 'articulação da mandíbula, perto do ouvido' },
  { key: 'badBreath', label: 'Mau hálito' },
  { key: 'toothMobility', label: 'Mobilidade dentária', detail: 'dente "mexendo"' },
  { key: 'missingTeeth', label: 'Dentes ausentes', detail: 'dentes que já foram perdidos' },
];

export default function OralSymptoms({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('oralSymptoms', k);

  const toggle = (key: keyof T) => onChange({ [key]: !data[key] } as Partial<T>);
  const anyChecked = SYMPTOMS.some(s => data[s.key]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Sintomas Bucais</h2>
        <p className="text-sm text-slate-500">Selecione todos os sintomas que está percebendo atualmente.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {SYMPTOMS.map((s, i) => {
          const modified = mi(String(s.key));
          const rowBg = modified
            ? 'bg-amber-50 hover:bg-amber-100'
            : data[s.key] ? 'bg-blue-50 hover:bg-blue-50' : 'hover:bg-slate-50';
          return (
            <label key={s.key}
              className={`flex items-start gap-3 px-6 py-4 cursor-pointer transition-colors ${
                i > 0 ? 'border-t border-slate-100' : ''
              } ${rowBg} ${modified ? 'border-l-4 border-amber-400' : ''}`}>
              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                data[s.key] ? 'bg-blue-600 border-blue-600' : 'border-slate-300'
              }`}>
                {data[s.key] && (
                  <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3">
                    <path d="M2 6l3 3 5-5" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <div className="flex-1">
                <span className="text-sm font-medium text-slate-700">
                  {s.label}{modified && <EditedBadge />}
                </span>
                {s.detail && <span className="text-xs text-slate-400 ml-1.5">{s.detail}</span>}
              </div>
              <input type="checkbox" checked={data[s.key]} onChange={() => toggle(s.key)} className="sr-only" />
            </label>
          );
        })}
      </div>

      {!anyChecked && (
        <p className="text-sm text-slate-400 text-center italic">
          Nenhum sintoma selecionado — se não houver, pode avançar normalmente.
        </p>
      )}
    </div>
  );
}
