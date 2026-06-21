import YesNoToggle from '../ui/YesNoToggle';
import { MainComplaint as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const DURATION = [
  { value: 'menos-1-semana', label: 'Menos de 1 semana' },
  { value: '1-4-semanas', label: '1 a 4 semanas' },
  { value: '1-3-meses', label: '1 a 3 meses' },
  { value: '3-6-meses', label: '3 a 6 meses' },
  { value: 'mais-6-meses', label: 'Mais de 6 meses' },
  { value: 'nao-preciso', label: 'Não sei precisar' },
];

const textareaCls = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-shadow';
const selectCls = 'w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow';

export default function MainComplaint({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('mainComplaint', k);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Queixa Principal</h2>
        <p className="text-sm text-slate-500">Conte-nos o que motivou sua consulta.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            O que motivou sua consulta?{mi('motivation') && <EditedBadge />}
          </label>
          <textarea rows={3} value={data.motivation} onChange={e => onChange({ motivation: e.target.value })}
            placeholder="Descreva com suas palavras o que está sentindo ou o que deseja resolver..."
            className={`${textareaCls} ${mi('motivation') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Há quanto tempo percebe esse problema?{mi('duration') && <EditedBadge />}
          </label>
          <select value={data.duration} onChange={e => onChange({ duration: e.target.value })}
            className={`${selectCls} ${mi('duration') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`}>
            <option value="">Selecione...</option>
            {DURATION.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>

        <div className="space-y-1">
          <div className={`flex items-center justify-between rounded py-2 px-2 -mx-2 ${mi('hasPain') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3' : ''}`}>
            <p className="text-sm text-slate-700">Existe dor?{mi('hasPain') && <EditedBadge />}</p>
            <YesNoToggle value={data.hasPain} onChange={v => onChange({ hasPain: v })} />
          </div>
          <div className={`flex items-center justify-between rounded py-2 px-2 -mx-2 ${mi('hasAestheticConcern') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3' : ''}`}>
            <p className="text-sm text-slate-700">Existe incômodo estético?{mi('hasAestheticConcern') && <EditedBadge />}</p>
            <YesNoToggle value={data.hasAestheticConcern} onChange={v => onChange({ hasAestheticConcern: v })} />
          </div>
          <div className={`flex items-center justify-between rounded py-2 px-2 -mx-2 ${mi('hasMasticationDifficulty') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3' : ''}`}>
            <p className="text-sm text-slate-700">Existe dificuldade para mastigar?{mi('hasMasticationDifficulty') && <EditedBadge />}</p>
            <YesNoToggle value={data.hasMasticationDifficulty} onChange={v => onChange({ hasMasticationDifficulty: v })} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            O que você espera resolver com o tratamento?{mi('expectations') && <EditedBadge />}
          </label>
          <textarea rows={2} value={data.expectations} onChange={e => onChange({ expectations: e.target.value })}
            placeholder="Ex.: quero resolver a dor, melhorar o sorriso, fazer uma revisão completa..."
            className={`${textareaCls} ${mi('expectations') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        </div>
      </div>
    </div>
  );
}
