import YesNoToggle from '../ui/YesNoToggle';
import { DentalHistory as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const LAST_VISIT = [
  { value: 'menos-6-meses', label: 'Menos de 6 meses' },
  { value: '6-12-meses', label: '6 a 12 meses' },
  { value: 'mais-de-1-ano', label: 'Mais de 1 ano' },
  { value: 'mais-de-2-anos', label: 'Mais de 2 anos' },
  { value: 'nunca-fui', label: 'Nunca fui ao dentista' },
];

export default function DentalHistory({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('dentalHistory', k);

  function Row({ label, fieldKey, value, onRowChange }: {
    label: string; fieldKey: string; value: boolean | null; onRowChange: (v: boolean) => void;
  }) {
    const mod = mi(fieldKey);
    return (
      <div className={`flex items-center justify-between py-1.5 gap-4 rounded px-1 -mx-1 ${mod ? 'bg-amber-50 border-l-2 border-amber-400 pl-2 ml-0' : ''}`}>
        <p className="text-sm text-slate-700 flex-1">{label}{mod && <EditedBadge />}</p>
        <YesNoToggle value={value} onChange={onRowChange} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Histórico Odontológico</h2>
        <p className="text-sm text-slate-500">Ajuda-nos a entender o que já foi feito.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Quando foi sua última consulta odontológica?{mi('lastVisit') && <EditedBadge />}
          </label>
          <select value={data.lastVisit} onChange={e => onChange({ lastVisit: e.target.value })}
            className={`w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              mi('lastVisit') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'
            }`}>
            <option value="">Selecione...</option>
            {LAST_VISIT.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-2">
          <Row label="Já fez implantes dentários?" fieldKey="hasImplants" value={data.hasImplants} onRowChange={v => onChange({ hasImplants: v })} />
          <Row label="Já fez coroas, facetas ou próteses?" fieldKey="hasCrownsOrVeneers" value={data.hasCrownsOrVeneers} onRowChange={v => onChange({ hasCrownsOrVeneers: v })} />
          <Row label="Já fez tratamento periodontal (da gengiva)?" fieldKey="hasPeriodontalTreatment" value={data.hasPeriodontalTreatment} onRowChange={v => onChange({ hasPeriodontalTreatment: v })} />
          <Row label="Já usou aparelho ortodôntico?" fieldKey="hasOrthodontics" value={data.hasOrthodontics} onRowChange={v => onChange({ hasOrthodontics: v })} />
        </div>

        <div className="border-t border-slate-100 pt-4">
          <div className={`flex items-center justify-between mb-3 gap-4 rounded px-1 -mx-1 py-1 ${mi('hadBadExperience') ? 'bg-amber-50 border-l-2 border-amber-400 pl-2 ml-0' : ''}`}>
            <p className="text-sm font-medium text-slate-700">
              Já teve alguma experiência odontológica desconfortável ou negativa?{mi('hadBadExperience') && <EditedBadge />}
            </p>
            <YesNoToggle value={data.hadBadExperience} onChange={v => onChange({ hadBadExperience: v })} />
          </div>
          {data.hadBadExperience && (
            <div>
              <label className="block text-xs text-slate-500 mb-1.5">
                O que aconteceu? (opcional, mas ajuda muito){mi('badExperienceDescription') && <EditedBadge />}
              </label>
              <textarea rows={2} value={data.badExperienceDescription}
                onChange={e => onChange({ badExperienceDescription: e.target.value })}
                placeholder="Descreva brevemente..."
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                  mi('badExperienceDescription') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'
                }`} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
