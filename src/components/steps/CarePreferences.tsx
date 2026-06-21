import YesNoToggle from '../ui/YesNoToggle';
import { CarePreferences as T, ExplanationPreference, TreatmentPlanPreference } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const CONCERNS = [
  { value: 'dor', label: 'Dor' },
  { value: 'custo', label: 'Custo' },
  { value: 'tempo', label: 'Tempo de tratamento' },
  { value: 'estetica', label: 'Estética' },
  { value: 'durabilidade', label: 'Durabilidade' },
  { value: 'previsibilidade', label: 'Previsibilidade' },
];

const EXPLANATION: { value: ExplanationPreference; label: string; desc: string }[] = [
  { value: 'detailed', label: 'Detalhadas', desc: 'Quero entender cada etapa' },
  { value: 'objective', label: 'Objetivas', desc: 'Prefiro o resumo direto' },
];

const PLAN: { value: TreatmentPlanPreference; label: string; desc: string }[] = [
  { value: 'complete', label: 'Plano completo', desc: 'Quero ver tudo de uma vez' },
  { value: 'staged', label: 'Por etapas', desc: 'Prefiro receber aos poucos' },
];

export default function CarePreferences({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('carePreferences', k);

  const toggleConcern = (val: string) => {
    const list = data.mainConcerns.includes(val)
      ? data.mainConcerns.filter(x => x !== val)
      : [...data.mainConcerns, val];
    onChange({ mainConcerns: list });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Preferências de Atendimento</h2>
        <p className="text-sm text-slate-500">Ajuda-nos a adaptar a consulta ao seu perfil.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
        <div>
          <p className="text-sm font-medium text-slate-700 mb-3">
            Como prefere receber as informações durante a consulta?{mi('prefersDetailedExplanations') && <EditedBadge />}
          </p>
          <div className={mi('prefersDetailedExplanations') ? 'border-l-2 border-amber-400 pl-2 -ml-2 py-1 rounded bg-amber-50/30' : ''}>
            <div className="grid grid-cols-2 gap-2">
              {EXPLANATION.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => onChange({ prefersDetailedExplanations: opt.value })}
                  className={`py-3 px-3 rounded-lg text-sm font-medium border text-left transition-colors ${
                    data.prefersDetailedExplanations === opt.value
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}>
                  <div>{opt.label}</div>
                  <div className={`text-xs mt-0.5 font-normal ${data.prefersDetailedExplanations === opt.value ? 'text-blue-200' : 'text-slate-400'}`}>{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`border-t border-slate-100 pt-5 flex items-center justify-between gap-4 rounded px-2 py-1 -mx-2 ${mi('fearsTreatment') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3 border-t-0 mt-0' : ''}`}>
          <p className="text-sm font-medium text-slate-700">
            Você tem medo de tratamento odontológico?{mi('fearsTreatment') && <EditedBadge />}
          </p>
          <YesNoToggle value={data.fearsTreatment} onChange={v => onChange({ fearsTreatment: v })} />
        </div>

        <div className="border-t border-slate-100 pt-5">
          <p className="text-sm font-medium text-slate-700 mb-3">
            O que mais lhe preocupa em um tratamento? (pode marcar mais de um){mi('mainConcerns') && <EditedBadge />}
          </p>
          <div className={mi('mainConcerns') ? 'border-l-2 border-amber-400 pl-2 -ml-2 py-1 rounded bg-amber-50/30' : ''}>
            <div className="grid grid-cols-2 gap-2">
              {CONCERNS.map(opt => (
                <button key={opt.value} type="button" onClick={() => toggleConcern(opt.value)}
                  className={`py-2.5 px-3 rounded-lg text-sm font-medium border text-left transition-colors ${
                    data.mainConcerns.includes(opt.value)
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <p className="text-sm font-medium text-slate-700 mb-3">
            Como prefere receber o plano de tratamento?{mi('prefersTreatmentPlan') && <EditedBadge />}
          </p>
          <div className={mi('prefersTreatmentPlan') ? 'border-l-2 border-amber-400 pl-2 -ml-2 py-1 rounded bg-amber-50/30' : ''}>
            <div className="grid grid-cols-2 gap-2">
              {PLAN.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => onChange({ prefersTreatmentPlan: opt.value })}
                  className={`py-3 px-3 rounded-lg text-sm font-medium border text-left transition-colors ${
                    data.prefersTreatmentPlan === opt.value
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}>
                  <div>{opt.label}</div>
                  <div className={`text-xs mt-0.5 font-normal ${data.prefersTreatmentPlan === opt.value ? 'text-blue-200' : 'text-slate-400'}`}>{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
