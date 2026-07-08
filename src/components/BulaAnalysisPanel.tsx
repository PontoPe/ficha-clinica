import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  analyzeBulaPDF,
  fileToBase64,
  validatePdfFile,
  BulaAnalysis,
  BulaInteraction,
  RateLimitError,
  RATE_LIMIT_RETRY_MS,
} from '../services/claudeAnalysis';
import type { LocalBulaResult } from '../utils/bulaParser';
import { usePrivacy } from '../contexts/PrivacyContext';

// ── Constantes ────────────────────────────────────────────────────────────────
// sessionStorage (não localStorage): a chave some ao fechar a aba — protege PC compartilhado.
const API_KEY_STORAGE = 'anthropic_api_key';

type Status = 'idle' | 'converting' | 'analyzing' | 'rate_limit' | 'done' | 'error';
type LocalStatus = 'idle' | 'parsing' | 'done';

const SEV_STYLE: Record<BulaInteraction['gravidade'], string> = {
  alta:     'bg-red-50 border-red-200 text-red-800',
  moderada: 'bg-amber-50 border-amber-200 text-amber-800',
  baixa:    'bg-yellow-50 border-yellow-200 text-yellow-700',
};
const SEV_LABEL: Record<BulaInteraction['gravidade'], string> = {
  alta: 'Alta', moderada: 'Moderada', baixa: 'Baixa',
};
const SEV_DOT: Record<BulaInteraction['gravidade'], string> = {
  alta: '🔴', moderada: '🟡', baixa: '🟢',
};

// ── Componente ────────────────────────────────────────────────────────────────
interface Props {
  /** Nome do medicamento a ser analisado (conforme digitado pelo paciente) */
  drugName: string;
  /** Nomes dos outros medicamentos do paciente (para verificar interações) */
  otherMedications: string[];
}

export function BulaAnalysisPanel({ drugName, otherMedications }: Props) {
  const { allowOnline, setAllowOnline } = usePrivacy();

  // Chave API — guardada por sessão (sessionStorage), nunca em localStorage
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem(API_KEY_STORAGE) ?? '');
  const [showKeyInput, setShowKeyInput] = useState(!sessionStorage.getItem(API_KEY_STORAGE));
  const [tempKey, setTempKey] = useState(apiKey);

  // Arquivo
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Camada LOCAL (programação, sem rede) ──────────────────────────────────────
  const [localStatus, setLocalStatus] = useState<LocalStatus>('idle');
  const [localResult, setLocalResult] = useState<LocalBulaResult | null>(null);
  const [wantAI, setWantAI] = useState(false); // usuário optou por aprofundar com IA

  // Estado da análise por IA
  const [status, setStatus] = useState<Status>('idle');
  const [analysis, setAnalysis] = useState<BulaAnalysis | null>(null);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);

  // Painel aberto
  const [open, setOpen] = useState(false);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const resetAll = () => {
    setFile(null);
    setLocalStatus('idle');
    setLocalResult(null);
    setWantAI(false);
    setStatus('idle');
    setAnalysis(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const runLocal = useCallback(async (f: File) => {
    setLocalStatus('parsing');
    try {
      // Import dinâmico: pdfjs (~1,4 MB) só carrega quando o usuário abre a bula.
      const { analyzeBulaLocally } = await import('../utils/bulaParser');
      const res = await analyzeBulaLocally(f, drugName);
      setLocalResult(res);
    } catch {
      setLocalResult(null);
    }
    setLocalStatus('done');
  }, [drugName]);

  const pickFile = useCallback((f: File) => {
    const err = validatePdfFile(f);
    if (err) { setError(err); return; }
    setFile(f);
    setError('');
    setStatus('idle');
    setAnalysis(null);
    setWantAI(false);
    void runLocal(f);
  }, [runLocal]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f) pickFile(f);
  }, [pickFile]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) pickFile(f);
  };

  const saveApiKey = () => {
    const k = tempKey.trim();
    sessionStorage.setItem(API_KEY_STORAGE, k);
    setApiKey(k);
    setShowKeyInput(false);
  };

  // Contador regressivo durante rate-limit → dispara retry automático
  useEffect(() => {
    if (status !== 'rate_limit') return;
    setCountdown(Math.ceil(RATE_LIMIT_RETRY_MS / 1000));
    const tick = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000);
    const retry = setTimeout(() => { void runAnalysis(); }, RATE_LIMIT_RETRY_MS);
    return () => { clearInterval(tick); clearTimeout(retry); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const runAnalysis = async () => {
    if (!file || !apiKey.trim()) return;
    setStatus('converting');
    setError('');
    try {
      const b64 = await fileToBase64(file);
      setStatus('analyzing');
      const result = await analyzeBulaPDF(b64, drugName, otherMedications, apiKey.trim());
      setAnalysis(result);
      setStatus('done');
    } catch (e) {
      if (e instanceof RateLimitError) {
        setStatus('rate_limit');
      } else {
        setError((e as Error).message ?? 'Erro desconhecido.');
        setStatus('error');
      }
    }
  };

  const analyze = () => {
    sessionStorage.setItem(API_KEY_STORAGE, apiKey.trim());
    void runAnalysis();
  };

  const close = () => { setOpen(false); resetAll(); };

  const loading = status === 'converting' || status === 'analyzing';
  const loadingLabel = status === 'converting' ? 'Preparando arquivo…' : 'Analisando bula com IA…';
  const isRateLimit = status === 'rate_limit';

  // ── Render ───────────────────────────────────────────────────────────────────
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 hover:text-violet-800 px-2.5 py-1.5 rounded-lg border border-violet-200 hover:bg-violet-50 transition-colors"
      >
        {/* PDF icon */}
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 flex-shrink-0">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
        </svg>
        Analisar bula
      </button>
    );
  }

  return (
    <div className="mt-3 border border-violet-200 rounded-xl overflow-hidden">
      {/* ── Cabeçalho ── */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-violet-50 border-b border-violet-200">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-violet-600 flex-shrink-0">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
        </svg>
        <span className="text-xs font-semibold text-violet-800 flex-1">Análise de Bula</span>
        <span className="text-[10px] font-mono text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded">No dispositivo</span>
        <button type="button" onClick={close}
          className="ml-2 text-violet-400 hover:text-violet-700 text-xs leading-none p-0.5">✕</button>
      </div>

      <div className="p-4 space-y-4 bg-white">
        {/* ── Zona de upload — camada local roda sem rede/consentimento ── */}
        {status !== 'done' && !loading && !isRateLimit && (
          !file ? (
            <div
              onDragOver={e => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl py-8 px-4 text-center cursor-pointer select-none transition-colors ${
                drag
                  ? 'border-violet-400 bg-violet-50'
                  : 'border-slate-200 hover:border-violet-300 hover:bg-violet-50/30'
              }`}
            >
              {/* PDF upload illustration */}
              <svg viewBox="0 0 48 48" className="w-12 h-12 mx-auto mb-3" fill="none">
                <rect x="6" y="2" width="28" height="38" rx="3" className={drag ? 'fill-violet-100' : 'fill-slate-100'} />
                <rect x="6" y="2" width="28" height="38" rx="3" stroke="currentColor" strokeWidth="1.5"
                  className={drag ? 'text-violet-400' : 'text-slate-300'} />
                <path d="M28 2v10h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
                  className={drag ? 'text-violet-400' : 'text-slate-300'} />
                <circle cx="36" cy="36" r="10" className={drag ? 'fill-violet-500' : 'fill-slate-400'} />
                <path d="M36 30v12M30 36l6-6 6 6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="text-sm font-semibold text-slate-600">
                {drag ? 'Solte o arquivo aqui' : 'Arraste a bula em PDF'}
              </p>
              <p className="text-xs text-slate-400 mt-1">ou clique para selecionar · máx. 10 MB</p>
              <p className="text-[11px] text-emerald-600 mt-2">Leitura feita no próprio dispositivo, sem enviar dados.</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={onFileChange}
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 px-3 py-2.5 bg-violet-50 border border-violet-200 rounded-lg">
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-7 h-7 text-violet-500 flex-shrink-0">
                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
              </svg>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-violet-800 truncate">{file.name}</p>
                <p className="text-[10px] text-violet-400 mt-0.5">{(file.size / 1024).toFixed(0)} KB · PDF</p>
              </div>
              <button type="button" onClick={resetAll} title="Remover arquivo"
                className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors">
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                  <path d="M5.28 4.22a.75.75 0 00-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 101.06 1.06L8 9.06l2.72 2.72a.75.75 0 101.06-1.06L9.06 8l2.72-2.72a.75.75 0 00-1.06-1.06L8 6.94 5.28 4.22z"/>
                </svg>
              </button>
            </div>
          )
        )}

        {/* ── Erro ── */}
        {error && (
          <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-lg">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
              <p className="text-xs text-red-700 font-semibold mb-0.5">Erro</p>
              <p className="text-xs text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* ── Camada local: processando ── */}
        {localStatus === 'parsing' && (
          <div className="flex items-center gap-3 py-4 justify-center text-slate-500">
            <svg className="w-5 h-5 animate-spin text-violet-500" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20"/>
              <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            <span className="text-xs font-medium">Lendo a bula no dispositivo…</span>
          </div>
        )}

        {/* ── Camada local: resultado ── */}
        {localStatus === 'done' && localResult && status !== 'done' && (
          <LocalResult result={localResult} />
        )}

        {/* ── Escalação para IA ── */}
        {localStatus === 'done' && localResult && status !== 'done' && !loading && !isRateLimit && (
          !wantAI ? (
            <button
              type="button"
              onClick={() => setWantAI(true)}
              className={`w-full py-2.5 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 ${
                localResult.needsAI
                  ? 'bg-violet-600 text-white hover:bg-violet-700'
                  : 'bg-white border border-violet-300 text-violet-700 hover:bg-violet-50'
              }`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
              </svg>
              {localResult.needsAI ? 'Analisar com IA (envia dados online)' : 'Aprofundar com IA (envia dados online)'}
            </button>
          ) : (
            <AIEscalation
              allowOnline={allowOnline}
              setAllowOnline={setAllowOnline}
              showKeyInput={showKeyInput}
              tempKey={tempKey}
              setTempKey={setTempKey}
              apiKey={apiKey}
              saveApiKey={saveApiKey}
              onEditKey={() => { setTempKey(apiKey); setShowKeyInput(true); }}
              canAnalyze={Boolean(allowOnline && file && status === 'idle' && apiKey.trim())}
              onAnalyze={analyze}
            />
          )
        )}

        {/* ── IA: Carregando ── */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-8">
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 animate-spin text-violet-200" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"/>
              </svg>
              <svg className="w-10 h-10 animate-spin text-violet-600 absolute inset-0" viewBox="0 0 24 24" fill="none"
                style={{ animationDuration: '0.75s' }}>
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-violet-700">{loadingLabel}</p>
            <p className="text-[11px] text-slate-400">Isso pode levar alguns segundos…</p>
          </div>
        )}

        {/* ── IA: Rate limit — countdown + retry automático ── */}
        {isRateLimit && (
          <div className="flex flex-col items-center gap-3 py-6 px-4 bg-amber-50 border border-amber-200 rounded-xl text-center">
            <div className="relative w-14 h-14">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle cx="28" cy="28" r="24" fill="none" stroke="#fde68a" strokeWidth="4"/>
                <circle cx="28" cy="28" r="24" fill="none" stroke="#f59e0b" strokeWidth="4"
                  strokeDasharray={`${2 * Math.PI * 24}`}
                  strokeDashoffset={`${2 * Math.PI * 24 * (1 - countdown / Math.ceil(RATE_LIMIT_RETRY_MS / 1000))}`}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-amber-700">
                {countdown}s
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800">Limite de uso atingido</p>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                O PDF é grande demais para processar agora.<br/>
                Tentativa automática em <strong>{countdown}s</strong>…
              </p>
            </div>
            <p className="text-[10px] text-amber-500">
              Dica: bulas menores (até ~200 KB) funcionam sem espera.
            </p>
          </div>
        )}

        {/* ── IA: Resultado ── */}
        {status === 'done' && analysis && (
          <div className="space-y-3">
            {/* Header resultado */}
            <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-green-500">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="text-xs font-semibold text-green-700">Análise concluída</span>
              <span className="ml-auto text-[10px] text-slate-400 font-mono">Claude AI · {file?.name}</span>
            </div>

            {/* Dados farmacológicos */}
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
              <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Princípio ativo</span>
              <span className="text-slate-800 font-semibold">{analysis.principioAtivo}</span>
              <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Classe terapêutica</span>
              <span className="text-slate-700">{analysis.classeTerapeutica}</span>
            </div>

            {/* Cuidados odontológicos */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 mb-1.5">
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                Cuidados Odontológicos
              </p>
              <p className="text-xs text-amber-900 leading-relaxed">{analysis.cuidadosOdontologicos}</p>
            </div>

            {/* Interações */}
            {analysis.interacoesDetectadas?.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-rose-700 mb-2 flex items-center gap-1.5">
                  <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                    <path d="M8.982 1.566a1.13 1.13 0 00-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 01-1.1 0L7.1 5.995A.905.905 0 018 5zm.002 6a1 1 0 110 2 1 1 0 010-2z" />
                  </svg>
                  Interações Detectadas ({analysis.interacoesDetectadas.length})
                </p>
                <div className="space-y-2">
                  {analysis.interacoesDetectadas.map((int, i) => (
                    <div key={i} className={`border rounded-lg p-3 text-xs ${SEV_STYLE[int.gravidade] ?? 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold flex items-center gap-1">
                          {SEV_DOT[int.gravidade]} {int.medicamento}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-white/70 rounded font-medium border border-current/20">
                          {SEV_LABEL[int.gravidade] ?? int.gravidade}
                        </span>
                      </div>
                      <p className="leading-relaxed opacity-90">{int.descricao}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contraindicações */}
            {analysis.contraindicacoes && analysis.contraindicacoes.trim() && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-[11px] font-semibold text-red-700 mb-1.5 flex items-center gap-1.5">
                  <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                    <path d="M8 15A7 7 0 108 1a7 7 0 000 14zM6.75 5.25a.75.75 0 000 1.5h.75v3.5a.75.75 0 001.5 0v-4.25a.75.75 0 00-.75-.75h-1.5zM8 11a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                  Contraindicações Odontológicas
                </p>
                <p className="text-xs text-red-800 leading-relaxed">{analysis.contraindicacoes}</p>
              </div>
            )}

            {/* Disclaimer + botão nova análise */}
            <div className="pt-1 border-t border-slate-100 flex items-start justify-between gap-3">
              <p className="text-[10px] text-slate-400 leading-relaxed italic">
                ⚠ Gerado por IA com base na bula fornecida. Confirme sempre com fontes clínicas antes de prescrever.
              </p>
              <button type="button" onClick={resetAll}
                className="flex-shrink-0 text-[11px] text-violet-500 hover:text-violet-700 hover:underline font-medium whitespace-nowrap">
                Nova análise
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Resultado da camada local (programação, sem IA) ───────────────────────────
function LocalResult({ result }: { result: LocalBulaResult }) {
  const { principioAtivo, classeTerapeutica, cuidadosOdontologicos, matchedCatalog,
          contraindicacoes, mencoesOdontologicas, hasText } = result;

  return (
    <div className="space-y-3">
      {/* Bula escaneada — camada local não consegue ler */}
      {!hasText && (
        <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5">
            <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <p className="text-xs text-amber-800 leading-relaxed">
            Esta bula parece ser uma <strong>imagem escaneada</strong> (sem texto). A leitura no
            dispositivo não funciona aqui — use a análise por IA abaixo.
          </p>
        </div>
      )}

      {/* Catálogo clínico local */}
      {matchedCatalog && (
        <>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
            <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Princípio ativo</span>
            <span className="text-slate-800 font-semibold">{principioAtivo}</span>
            {classeTerapeutica && <>
              <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Classe terapêutica</span>
              <span className="text-slate-700">{classeTerapeutica}</span>
            </>}
          </div>
          {cuidadosOdontologicos && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 mb-1.5">
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                Cuidados Odontológicos
                <span className="ml-auto text-[9px] font-normal text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">catálogo clínico</span>
              </p>
              <p className="text-xs text-amber-900 leading-relaxed">{cuidadosOdontologicos}</p>
            </div>
          )}
        </>
      )}

      {/* Menções odontológicas extraídas literalmente da bula */}
      {mencoesOdontologicas.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-violet-500">
              <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 3a1 1 0 110 2 1 1 0 010-2zm1 8H7v-1h.5V8H7V7h1.5a.5.5 0 01.5.5V11h.5v1z"/>
            </svg>
            Trechos da bula sobre fármacos odontológicos
            <span className="ml-auto text-[9px] font-normal text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">extraído, não interpretado</span>
          </p>
          <div className="space-y-2">
            {mencoesOdontologicas.map((h, i) => (
              <div key={i} className="border border-slate-200 rounded-lg p-2.5 text-xs bg-slate-50">
                <span className="font-semibold text-violet-700 capitalize">{h.termos.join(', ')}</span>
                <p className="text-slate-600 leading-relaxed mt-0.5">“{h.trecho}”</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contraindicações — trecho literal da bula */}
      {contraindicacoes && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-[11px] font-semibold text-red-700 mb-1.5 flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
              <path d="M8 15A7 7 0 108 1a7 7 0 000 14zM6.75 5.25a.75.75 0 000 1.5h.75v3.5a.75.75 0 001.5 0v-4.25a.75.75 0 00-.75-.75h-1.5zM8 11a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
            Contraindicações (trecho da bula)
          </p>
          <p className="text-xs text-red-800 leading-relaxed">{contraindicacoes}</p>
        </div>
      )}

      {/* Nada foi resolvido localmente */}
      {hasText && !matchedCatalog && mencoesOdontologicas.length === 0 && !contraindicacoes && (
        <p className="text-xs text-slate-500 italic text-center py-2">
          A leitura no dispositivo não identificou informações odontológicas relevantes nesta bula.
          Use a análise por IA abaixo para um resultado mais completo.
        </p>
      )}
    </div>
  );
}

// ── Bloco de escalação para IA (consentimento + chave + botão) ────────────────
interface AIEscalationProps {
  allowOnline: boolean;
  setAllowOnline: (v: boolean) => void;
  showKeyInput: boolean;
  tempKey: string;
  setTempKey: (v: string) => void;
  apiKey: string;
  saveApiKey: () => void;
  onEditKey: () => void;
  canAnalyze: boolean;
  onAnalyze: () => void;
}

function AIEscalation(p: AIEscalationProps) {
  return (
    <div className="space-y-3 pt-3 border-t border-slate-100">
      <p className="text-[11px] font-semibold text-violet-700 flex items-center gap-1.5">
        <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M8 1a7 7 0 100 14A7 7 0 008 1z"/>
        </svg>
        Análise aprofundada por IA (Claude)
      </p>

      {/* Aviso de privacidade: recurso envia dados para fora */}
      {!p.allowOnline && (
        <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5">
            <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-amber-800">Isto envia dados para fora do dispositivo</p>
            <p className="text-xs text-amber-700 leading-relaxed mt-0.5">
              O PDF da bula e os nomes dos medicamentos do paciente serão enviados à API da
              Anthropic (Claude). A leitura no dispositivo acima não envia nada.
            </p>
            <button
              type="button"
              onClick={() => p.setAllowOnline(true)}
              className="mt-2 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              Ativar consultas online
            </button>
          </div>
        </div>
      )}

      {/* Chave API */}
      {p.allowOnline && (p.showKeyInput ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-slate-400">
              <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" />
            </svg>
            Chave API da Anthropic
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={p.tempKey}
              onChange={e => p.setTempKey(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && p.tempKey.trim() && p.saveApiKey()}
              placeholder="sk-ant-api03-…"
              className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 font-mono bg-slate-50"
            />
            <button
              type="button"
              onClick={p.saveApiKey}
              disabled={!p.tempKey.trim()}
              className="text-xs px-3 py-2 bg-violet-600 text-white rounded-lg disabled:opacity-40 hover:bg-violet-700 transition-colors font-medium"
            >
              Salvar
            </button>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            A chave fica só nesta sessão do navegador (apagada ao fechar a aba) e é enviada
            apenas à API da Anthropic para autenticar a análise.{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer"
              className="text-violet-500 hover:underline">Obter chave ↗</a>
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[11px]">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-green-500">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="text-slate-500">Chave API configurada</span>
          <button type="button" onClick={p.onEditKey}
            className="text-violet-500 hover:underline ml-1">alterar</button>
        </div>
      ))}

      {/* Botão analisar */}
      {p.canAnalyze && (
        <button
          type="button"
          onClick={p.onAnalyze}
          className="w-full py-2.5 bg-violet-600 text-white text-sm font-semibold rounded-xl hover:bg-violet-700 active:scale-[.98] transition-all flex items-center justify-center gap-2"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
          </svg>
          Analisar bula com IA
        </button>
      )}

      {p.allowOnline && !p.apiKey.trim() && !p.showKeyInput && (
        <p className="text-xs text-center text-slate-400 italic">
          Configure a chave API para prosseguir com a análise.
        </p>
      )}
    </div>
  );
}
