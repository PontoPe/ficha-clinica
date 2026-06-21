import YesNoToggle from '../ui/YesNoToggle';
import { Medications as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const textareaCls = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-shadow';

export default function MedicationsAllergies({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('medications', k);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Medicamentos e Alergias</h2>
        <p className="text-sm text-slate-500">Essencial para sua segurança durante o atendimento.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
        <div>
          <div className={`flex items-center justify-between mb-3 rounded px-2 py-1 -mx-2 ${mi('takesMedications') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3' : ''}`}>
            <p className="text-sm font-medium text-slate-700">
              Usa algum medicamento atualmente?{mi('takesMedications') && <EditedBadge />}
            </p>
            <YesNoToggle value={data.takesMedications} onChange={v => onChange({ takesMedications: v })} />
          </div>
          {data.takesMedications && (
            <div>
              <label className="block text-xs text-slate-500 mb-1.5">
                Liste os medicamentos (nome e dosagem, se souber):{mi('medicationsList') && <EditedBadge />}
              </label>
              <textarea rows={3} value={data.medicationsList}
                onChange={e => onChange({ medicationsList: e.target.value })}
                placeholder="Ex.: Losartana 50mg, Metformina 850mg, Sinvastatina 20mg..."
                className={`${textareaCls} ${mi('medicationsList') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 pt-5">
          <div className={`flex items-center justify-between mb-3 rounded px-2 py-1 -mx-2 ${mi('hasAllergies') ? 'bg-amber-50 border-l-2 border-amber-400 ml-0 pl-3' : ''}`}>
            <p className="text-sm font-medium text-slate-700">
              Possui alguma alergia conhecida?{mi('hasAllergies') && <EditedBadge />}
            </p>
            <YesNoToggle value={data.hasAllergies} onChange={v => onChange({ hasAllergies: v })} />
          </div>
          {data.hasAllergies && (
            <div>
              <label className="block text-xs text-slate-500 mb-1.5">
                Liste as alergias (medicamentos, anestésicos, látex, etc.):{mi('allergiesList') && <EditedBadge />}
              </label>
              <textarea rows={2} value={data.allergiesList}
                onChange={e => onChange({ allergiesList: e.target.value })}
                placeholder="Ex.: Penicilina, Dipirona, látex..."
                className={`${textareaCls} ${mi('allergiesList') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
            </div>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <p className="text-xs text-blue-700 leading-relaxed">
          <strong>Por que perguntamos?</strong> Alguns medicamentos interagem com anestésicos
          e outros materiais odontológicos. Essa informação é essencial para garantir sua segurança.
        </p>
      </div>
    </div>
  );
}
