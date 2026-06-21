import { Consent as T } from '../../types/form';
import { useScan, EditedBadge } from '../../contexts/ScanContext';

// ── Dados do responsável pelo tratamento (LGPD art. 41) ──────────────────────
const RESPONSAVEL = {
  nome:      'Consultório Dr. Danilo Caldas',
  cidade:    'Curitiba – PR',
  cro:       'CRO-PR 982-9',
  contato:   'danilocaldas@hotmail.com',
};

interface Props { data: T; onChange: (p: Partial<T>) => void; }

export default function Consent({ data, onChange }: Props) {
  const { isModified } = useScan();
  const mi = (k: string) => isModified('consent', k);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">Consentimento</h2>
        <p className="text-sm text-slate-500">Última etapa antes de revisar suas respostas.</p>
      </div>

      {/* ── Termo de Consentimento ── */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-5">

        {/* Identificação do responsável */}
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
          </svg>
          <div className="text-xs text-slate-500 leading-relaxed">
            <p className="font-semibold text-slate-700 text-sm mb-0.5">{RESPONSAVEL.nome}</p>
            <p>{RESPONSAVEL.cidade} · {RESPONSAVEL.cro}</p>
            <p>Contato para solicitações LGPD: <span className="text-blue-600">{RESPONSAVEL.contato}</span></p>
          </div>
        </div>

        {/* Finalidade do uso */}
        <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-600 leading-relaxed space-y-3">
          <p className="font-medium text-slate-700">Suas informações serão utilizadas exclusivamente para:</p>
          <ul className="list-disc list-inside space-y-1.5 text-slate-500">
            <li>Avaliação odontológica e planejamento da consulta</li>
            <li>Garantia da sua segurança durante os procedimentos</li>
            <li>Personalização do atendimento às suas necessidades de saúde</li>
          </ul>
        </div>

        {/* Direitos do titular (LGPD) */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: '🔒', text: 'Dados não compartilhados com terceiros' },
            { icon: '📋', text: 'Armazenados com segurança no prontuário' },
            { icon: '✏️', text: 'Você pode corrigir ou revogar a qualquer momento' },
            { icon: '📧', text: 'Solicite acesso ou exclusão por e-mail' },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-2 bg-blue-50 rounded-lg px-3 py-2">
              <span className="text-sm leading-none mt-0.5">{item.icon}</span>
              <p className="text-xs text-blue-800 leading-snug">{item.text}</p>
            </div>
          ))}
        </div>

        {/* Base legal */}
        <p className="text-[11px] text-slate-400 leading-relaxed border-t border-slate-100 pt-3">
          Coleta e tratamento de dados realizado com base no legítimo interesse e consentimento
          do titular (Lei nº 13.709/2018 — LGPD, arts. 7º e 11). Os dados de saúde são tratados
          exclusivamente para prestação de serviço odontológico (art. 11, II, "f").
        </p>

        {/* Checkbox de consentimento */}
        <label className={`flex items-start gap-3 cursor-pointer group rounded-lg px-3 py-3 border transition-colors ${
          data.agreed
            ? 'bg-blue-50 border-blue-200'
            : 'bg-white border-slate-200 hover:border-blue-300'
        } ${mi('agreed') ? 'ring-2 ring-amber-300' : ''}`}>
          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
            data.agreed ? 'bg-blue-600 border-blue-600' : 'border-slate-300 group-hover:border-blue-400'
          }`} onClick={() => onChange({ agreed: !data.agreed })}>
            {data.agreed && (
              <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3">
                <path d="M2 6l3 3 5-5" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div className="flex-1">
            <span className="text-sm font-medium text-slate-700 leading-relaxed">
              Confirmo que as informações prestadas são verdadeiras e autorizo o{' '}
              <strong>{RESPONSAVEL.nome}</strong> a utilizá-las para fins de avaliação
              odontológica e planejamento da consulta, conforme descrito acima.
            </span>
            {mi('agreed') && <div className="mt-1"><EditedBadge /></div>}
          </div>
          <input type="checkbox" checked={data.agreed} onChange={() => onChange({ agreed: !data.agreed })} className="sr-only" />
        </label>
      </div>

      {/* Aviso clínico */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <p className="text-xs text-amber-800 leading-relaxed">
          <strong>Aviso:</strong> Este formulário não substitui o exame clínico e não
          constitui diagnóstico médico ou odontológico. O diagnóstico será realizado
          pelo profissional durante a consulta, com base em exame clínico completo.
        </p>
      </div>

      {!data.agreed && (
        <p className="text-xs text-center text-slate-400">
          Marque a caixa acima para continuar.
        </p>
      )}
    </div>
  );
}
