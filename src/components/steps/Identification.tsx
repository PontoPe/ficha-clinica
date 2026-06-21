import { Identification as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

interface Props { data: T; onChange: (p: Partial<T>) => void; }

const CONTACT = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Telefone' },
  { value: 'sms', label: 'SMS' },
] as const;

const inputCls = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow';

export default function Identification({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('identification', k);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Identificação</h2>
        <p className="text-sm text-slate-500">Vamos começar com algumas informações básicas.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Nome completo{mi('fullName') && <EditedBadge />}
          </label>
          <input type="text" value={data.fullName} onChange={e => onChange({ fullName: e.target.value })}
            placeholder="Seu nome completo"
            className={`${inputCls} ${mi('fullName') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Data de nascimento{mi('birthDate') && <EditedBadge />}
            </label>
            <input type="date" value={data.birthDate} onChange={e => onChange({ birthDate: e.target.value })}
              className={`${inputCls} ${mi('birthDate') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Profissão{mi('profession') && <EditedBadge />}
            </label>
            <input type="text" value={data.profession} onChange={e => onChange({ profession: e.target.value })}
              placeholder="Sua profissão"
              className={`${inputCls} ${mi('profession') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Peso{mi('weight') && <EditedBadge />}
            </label>
            <div className="relative">
              <input
                type="number" min="20" max="400" step="0.1"
                value={data.weight}
                onChange={e => onChange({ weight: e.target.value })}
                placeholder="70"
                className={`${inputCls} pr-10 ${mi('weight') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 pointer-events-none">kg</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Altura{mi('height') && <EditedBadge />}
            </label>
            <div className="relative">
              <input
                type="number" min="100" max="250"
                value={data.height}
                onChange={e => onChange({ height: e.target.value })}
                placeholder="170"
                className={`${inputCls} pr-10 ${mi('height') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 pointer-events-none">cm</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Telefone / WhatsApp{mi('phone') && <EditedBadge />}
          </label>
          <input type="tel" value={data.phone} onChange={e => onChange({ phone: e.target.value })}
            placeholder="(00) 00000-0000"
            className={`${inputCls} ${mi('phone') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            E-mail{mi('email') && <EditedBadge />}
          </label>
          <input type="email" value={data.email} onChange={e => onChange({ email: e.target.value })}
            placeholder="seu@email.com"
            className={`${inputCls} ${mi('email') ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300'}`} />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Canal preferido de contato{mi('preferredContact') && <EditedBadge />}
          </label>
          <div className={mi('preferredContact') ? 'border-l-2 border-amber-400 pl-2 -ml-2 py-1 rounded bg-amber-50/30' : ''}>
            <div className="grid grid-cols-2 gap-2">
              {CONTACT.map(opt => (
                <button key={opt.value} type="button" onClick={() => onChange({ preferredContact: opt.value })}
                  className={`py-2.5 px-3 rounded-lg text-sm font-medium border transition-colors ${
                    data.preferredContact === opt.value
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
