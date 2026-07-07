import { useRef, useState } from 'react';
import { FormData } from '../../types/form';
import { readFichaFromFile } from '../../utils/fichaFile';

interface Props {
  onStart: () => void;
  onDemo: () => void;
  hasSavedData?: boolean;
  onResume?: () => void;
  onImport?: (delta: Partial<FormData>) => void;
}

export default function Welcome({ onStart, onDemo, hasSavedData, onResume, onImport }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');
  const [pinFile, setPinFile] = useState<File | null>(null);  // arquivo criptografado aguardando PIN
  const [pin, setPin] = useState('');

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) e.target.value = '';           // permite reimportar o mesmo arquivo
    if (!f) return;
    setImportError(''); setPinFile(null); setPin('');
    const res = await readFichaFromFile(f);
    if (res.ok) { onImport?.(res.data); return; }
    if (res.reason === 'need-pin') { setPinFile(f); return; }   // pede PIN
    setImportError('Arquivo inválido ou corrompido. Selecione um arquivo exportado por este app.');
  }

  async function submitPin() {
    if (!pinFile || !pin) return;
    const res = await readFichaFromFile(pinFile, pin);
    if (res.ok) { setPinFile(null); setPin(''); onImport?.(res.data); return; }
    setImportError(res.reason === 'bad-pin' ? 'PIN incorreto. Tente novamente.' : 'Arquivo inválido.');
  }

  return (
    <div className="py-2">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-blue-700" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Ficha Clínica Inteligente</h1>
        <p className="text-slate-500 text-sm">Pré-consulta odontológica</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 mb-4">
        <h2 className="font-semibold text-slate-800 mb-3">Olá! Bem-vindo(a).</h2>
        <p className="text-sm text-slate-600 leading-relaxed mb-5">
          Este formulário foi criado para que seu dentista possa entender melhor sua saúde
          bucal e geral <strong>antes da consulta</strong>. Com suas respostas, aproveitamos
          o tempo da consulta com muito mais qualidade.
        </p>
        <ul className="space-y-2.5">
          {[
            'Leva cerca de 5 minutos para preencher',
            'Você pode revisar suas respostas antes de finalizar',
            'Os dados ficam apenas neste dispositivo — sem envio externo',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3">
                  <path d="M2 6l3 3 5-5" stroke="#1d4ed8" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="text-sm text-slate-600">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
        <p className="text-xs text-amber-800 leading-relaxed">
          <strong>Importante:</strong> Este formulário não substitui o exame clínico e não
          constitui diagnóstico médico ou odontológico. As informações são utilizadas
          exclusivamente para personalizar e planejar sua consulta.
        </p>
      </div>

      {hasSavedData ? (
        <>
          {/* Retomar progresso salvo */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-emerald-700">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-800">Você tem um preenchimento salvo</p>
              <p className="text-xs text-emerald-700 mt-0.5">Seus dados foram mantidos neste dispositivo. Quer continuar de onde parou?</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResume}
            className="w-full bg-blue-700 text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-blue-800 transition-colors shadow-sm mb-3"
          >
            Retomar onde parei
          </button>
          <button
            type="button"
            onClick={onStart}
            className="w-full bg-white border border-slate-300 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors mb-4"
          >
            Começar do zero
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onStart}
          className="w-full bg-blue-700 text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-blue-800 transition-colors shadow-sm mb-4"
        >
          Iniciar Preenchimento
        </button>
      )}

      {/* Importar ficha de arquivo local (.json) — substitui o antigo QR Code */}
      <div className="border-t border-slate-100 pt-4 mb-4">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 bg-white border border-slate-300 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0 text-slate-400">
            <path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v6.638l1.96-2.158a.75.75 0 111.08 1.04l-3.25 3.5a.75.75 0 01-1.08 0l-3.25-3.5a.75.75 0 111.08-1.04l1.96 2.158V3.75A.75.75 0 0110 3zm-5 12a1 1 0 100 2h10a1 1 0 100-2H5z" clipRule="evenodd" />
          </svg>
          Importar ficha de arquivo (.json)
        </button>
        <p className="text-[11px] text-slate-400 text-center mt-2 leading-relaxed">
          Reabra uma ficha salva anteriormente. O arquivo é lido localmente — nada é enviado pela internet.
        </p>

        {/* Arquivo criptografado → pede PIN */}
        {pinFile && (
          <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-600 mb-2 flex items-center gap-1.5">
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-slate-400">
                <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
              </svg>
              Ficha protegida — digite o PIN
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={e => { setPin(e.target.value); setImportError(''); }}
                onKeyDown={e => e.key === 'Enter' && pin && submitPin()}
                placeholder="PIN"
                className="flex-1 text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
              />
              <button
                type="button"
                onClick={submitPin}
                disabled={!pin}
                className="text-sm px-4 py-2 bg-blue-700 text-white rounded-lg disabled:opacity-40 hover:bg-blue-800 transition-colors font-medium"
              >
                Abrir
              </button>
            </div>
          </div>
        )}

        {importError && (
          <p className="text-xs text-red-600 text-center mt-2">{importError}</p>
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleFile}
        />
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={onDemo}
          className="text-xs text-slate-400 hover:text-slate-600 transition-colors underline underline-offset-2"
        >
          Carregar dados de demonstração
        </button>
      </div>
    </div>
  );
}
