import YesNoToggle from '../ui/YesNoToggle';
import { Aesthetics as T, PriorityLevel } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const IMPROVE = [
  { value: 'cor', label: 'Cor (clareamento)' },
  { value: 'forma', label: 'Forma dos dentes' },
  { value: 'alinhamento', label: 'Alinhamento' },
  { value: 'proporcao', label: 'Proporção / tamanho' },
];

const PRIORITY: { value: PriorityLevel; label: string; desc: string }[] = [
  { value: 'low', label: 'Baixa', desc: 'Posso esperar' },
  { value: 'medium', label: 'Média', desc: 'Quando possível' },
  { value: 'high', label: 'Alta', desc: 'Quero priorizar' },
];

export default function AestheticsExpectations({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('aesthetics', k);

  const toggleImprove = (val: string) => {
    const list = data.wantsToImprove.includes(val)
      ? data.wantsToImprove.filter(x => x !== val)
      : [...data.wantsToImprove, val];
    onChange({ wantsToImprove: list });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Estética e Expectativas</h2>
        <p className="text-sm text-slate-500">Como você se sente em relação ao seu sorriso?</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
        <div className={`flex items-center justify-between gap-4 rounded px-2 py-1 -mx-2 ${mi('satisfiedWithSmile') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3' : ''}`}>
          <p className="text-sm font-medium text-slate-700">
            Está satisfeito(a) com seu sorriso?{mi('satisfiedWithSmile') && <EditedBadge />}
          </p>
          <YesNoToggle value={data.satisfiedWithSmile} onChange={v => onChange({ satisfiedWithSmile: v })} />
        </div>

        {data.satisfiedWithSmile === false && (
          <>
            <div className="border-t border-slate-100 pt-5">
              <p className="text-sm font-medium text-slate-700 mb-3">
                Gostaria de melhorar algum aspecto? (pode marcar mais de um){mi('wantsToImprove') && <EditedBadge />}
              </p>
              <div className={mi('wantsToImprove') ? 'border-l-2 border-amber-400 pl-2 -ml-2 py-1 rounded bg-amber-50/30' : ''}>
                <div className="grid grid-cols-2 gap-2">
                  {IMPROVE.map(opt => (
                    <button key={opt.value} type="button" onClick={() => toggleImprove(opt.value)}
                      className={`py-2.5 px-3 rounded-lg text-sm font-medium border text-left transition-colors ${
                        data.wantsToImprove.includes(opt.value)
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                O que mais incomoda no seu sorriso?{mi('mainConcern') && <EditedBadge />}
              </label>
              <textarea rows={2} value={data.mainConcern}
                onChange={e => onChange({ mainConcern: e.target.value })}
                placeholder="Descreva com suas palavras..."
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                  mi('mainConcern') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'
                }`} />
            </div>

            <div>
              <p className="text-sm font-medium text-slate-700 mb-3">
                Qual é a prioridade para você?{mi('priorityLevel') && <EditedBadge />}
              </p>
              <div className={mi('priorityLevel') ? 'border-l-2 border-amber-400 pl-2 -ml-2 py-1 rounded bg-amber-50/30' : ''}>
                <div className="grid grid-cols-3 gap-2">
                  {PRIORITY.map(p => (
                    <button key={p.value} type="button" onClick={() => onChange({ priorityLevel: p.value })}
                      className={`py-2.5 px-2 rounded-lg text-sm font-medium border transition-colors text-center ${
                        data.priorityLevel === p.value
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}>
                      <div>{p.label}</div>
                      <div className={`text-xs mt-0.5 font-normal ${data.priorityLevel === p.value ? 'text-blue-200' : 'text-slate-400'}`}>{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
