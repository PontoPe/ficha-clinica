import { useState, useEffect } from 'react';
import { FormData, initialFormData } from './types/form';
import { getChangedFields } from './utils/fichaFile';
import { ScanContext, ScanContextValue } from './contexts/ScanContext';
import { PrivacyContext, ONLINE_CONSENT_KEY, readOnlineConsent } from './contexts/PrivacyContext';
import { demoFormData } from './data/demoData';
import StepIndicator from './components/StepIndicator';
import Welcome from './components/steps/Welcome';
import Identification from './components/steps/Identification';
import MainComplaint from './components/steps/MainComplaint';
import GeneralHealth from './components/steps/GeneralHealth';
import MedicationsAllergies from './components/steps/MedicationsAllergies';
import DentalHistory from './components/steps/DentalHistory';
import OralSymptoms from './components/steps/OralSymptoms';
import AestheticsExpectations from './components/steps/AestheticsExpectations';
import CarePreferences from './components/steps/CarePreferences';
import Consent from './components/steps/Consent';
import Review from './components/Review';
import DoctorSummary from './components/DoctorSummary';

type AppStep = 'welcome' | 'form' | 'review' | 'summary';

// ── Persistência ──────────────────────────────────────────────────────────────
const STORAGE_KEY = 'ficha-clinica-v1';
// Chaves sensíveis limpas ao encerrar/reiniciar (chave API guardada por sessão)
const API_KEY_STORAGE = 'anthropic_api_key';
// Expiração automática do rascunho salvo — dados de paciente não persistem indefinidamente
const STORAGE_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

function mergeFormData(saved: Partial<FormData>): FormData {
  return {
    identification:    { ...initialFormData.identification,    ...saved.identification },
    mainComplaint:     { ...initialFormData.mainComplaint,     ...saved.mainComplaint },
    generalHealth:     { ...initialFormData.generalHealth,     ...saved.generalHealth },
    medications:       { ...initialFormData.medications,       ...saved.medications },
    dentalHistory:     { ...initialFormData.dentalHistory,     ...saved.dentalHistory },
    oralSymptoms:      { ...initialFormData.oralSymptoms,      ...saved.oralSymptoms },
    aesthetics:        { ...initialFormData.aesthetics,        ...saved.aesthetics },
    carePreferences:   { ...initialFormData.carePreferences,   ...saved.carePreferences },
    consent:           { ...initialFormData.consent,           ...saved.consent },
  };
}

function loadSaved(): { formData: FormData; appStep: AppStep; formStep: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.formData) return null;
    // Expiração automática: rascunho vencido é apagado, não recarregado.
    if (typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt > STORAGE_TTL_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return { ...parsed, formData: mergeFormData(parsed.formData) };
  } catch {
    return null;
  }
}

// Lida uma vez no carregamento do módulo
const _saved = loadSaved();

const FORM_STEPS = [
  'Identificação',
  'Queixa Principal',
  'Saúde Geral',
  'Medicamentos e Alergias',
  'Histórico Odontológico',
  'Sintomas Bucais',
  'Estética e Expectativas',
  'Preferências de Atendimento',
  'Consentimento',
];

export default function App() {
  const [appStep, setAppStep] = useState<AppStep>('welcome');
  const [formStep, setFormStep] = useState(_saved?.formStep ?? 0);
  const [formData, setFormData] = useState<FormData>(_saved?.formData ?? initialFormData);
  const [returnToSummary, setReturnToSummary] = useState(false);
  // Ficha importada de arquivo: dados originais para comparação ("editado")
  const [qrSourceData, setQrSourceData] = useState<FormData | null>(null);

  // Consentimento para consultas online (RxNav/Claude). Padrão: desligado.
  const [allowOnline, setAllowOnlineState] = useState<boolean>(readOnlineConsent);
  function setAllowOnline(v: boolean) {
    setAllowOnlineState(v);
    try { sessionStorage.setItem(ONLINE_CONSENT_KEY, v ? '1' : '0'); } catch { /* ignore */ }
  }

  // Importa uma ficha de arquivo .json local (substitui o antigo fluxo de QR)
  function handleImportFicha(delta: Partial<FormData>) {
    const loaded = mergeFormData(delta);
    setFormData(loaded);
    setQrSourceData(loaded);
    setAppStep('form');
    setFormStep(0);
    scrollTop();
  }

  // Detecta se há progresso salvo relevante (passou da tela inicial)
  const hasSavedData = Boolean(
    _saved && (_saved.formStep > 0 || _saved.formData?.identification?.fullName)
  );

  // Salva no localStorage sempre que mudar
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ formData, appStep, formStep, savedAt: Date.now() }));
    } catch { /* quota excedida ou modo privado — ignora */ }
  }, [formData, appStep, formStep]);

  function updateSection<K extends keyof FormData>(section: K, patch: Partial<FormData[K]>) {
    setFormData(prev => ({ ...prev, [section]: { ...prev[section], ...patch } }));
  }

  function scrollTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

  function handleDemoLoad() { setFormData(demoFormData); setAppStep('form'); setFormStep(0); scrollTop(); }
  function handleStart() { setFormData(initialFormData); setAppStep('form'); setFormStep(0); scrollTop(); }

  function handleResume() {
    const step = _saved?.appStep;
    setAppStep(step && step !== 'welcome' ? step : 'form');
    setFormStep(_saved?.formStep ?? 0);
    scrollTop();
  }

  function handleNext() {
    if (returnToSummary && appStep === 'form') {
      setReturnToSummary(false);
      setAppStep('summary');
      scrollTop();
      return;
    }
    if (appStep === 'form') {
      if (formStep < FORM_STEPS.length - 1) { setFormStep(f => f + 1); scrollTop(); }
      else { setAppStep('review'); scrollTop(); }
    } else if (appStep === 'review') { setAppStep('summary'); scrollTop(); }
  }

  function handleBack() {
    if (appStep === 'form') {
      if (returnToSummary) { setReturnToSummary(false); setAppStep('summary'); scrollTop(); return; }
      if (formStep === 0) { setAppStep('welcome'); }
      else { setFormStep(f => f - 1); scrollTop(); }
    } else if (appStep === 'review') { setAppStep('form'); setFormStep(FORM_STEPS.length - 1); scrollTop(); }
    else if (appStep === 'summary') { setAppStep('review'); scrollTop(); }
  }

  function handleGoToStep(step: number) { setFormStep(step); setAppStep('form'); scrollTop(); }
  function handleEditFromSummary(step: number) { setFormStep(step); setReturnToSummary(true); setAppStep('form'); scrollTop(); }

  function handleReset() {
    // Limpa TODO dado sensível do dispositivo — protege PC compartilhado (LGPD)
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(API_KEY_STORAGE);
      sessionStorage.removeItem(ONLINE_CONSENT_KEY);
    } catch { /* ignore */ }
    setAllowOnlineState(false);
    setQrSourceData(null);
    setFormData(initialFormData);
    setAppStep('welcome');
    setFormStep(0);
    scrollTop();
  }

  const canAdvance = !(appStep === 'form' && formStep === 8 && !formData.consent.agreed);

  const nextLabel = () => {
    if (returnToSummary) return 'Salvar e Voltar ao Resumo';
    if (appStep === 'form' && formStep === 8) return 'Revisar Respostas';
    if (appStep === 'review') return 'Ver Resumo para o Dentista';
    return 'Avançar';
  };

  const showNav = appStep === 'form' || appStep === 'review';

  const renderStep = () => {
    if (appStep === 'welcome') return <Welcome onStart={handleStart} onDemo={handleDemoLoad} hasSavedData={hasSavedData} onResume={handleResume} onImport={handleImportFicha} />;
    if (appStep === 'review') return <Review formData={formData} onEditStep={handleGoToStep} />;
    if (appStep === 'summary') return <DoctorSummary formData={formData} onReset={handleReset} onEditStep={handleEditFromSummary} />;

    const steps = [
      <Identification key="id" data={formData.identification} onChange={p => updateSection('identification', p)} />,
      <MainComplaint key="mc" data={formData.mainComplaint} onChange={p => updateSection('mainComplaint', p)} />,
      <GeneralHealth key="gh" data={formData.generalHealth} onChange={p => updateSection('generalHealth', p)} />,
      <MedicationsAllergies key="ma" data={formData.medications} onChange={p => updateSection('medications', p)} />,
      <DentalHistory key="dh" data={formData.dentalHistory} onChange={p => updateSection('dentalHistory', p)} />,
      <OralSymptoms key="os" data={formData.oralSymptoms} onChange={p => updateSection('oralSymptoms', p)} />,
      <AestheticsExpectations key="ae" data={formData.aesthetics} onChange={p => updateSection('aesthetics', p)} />,
      <CarePreferences key="cp" data={formData.carePreferences} onChange={p => updateSection('carePreferences', p)} />,
      <Consent key="co" data={formData.consent} onChange={p => updateSection('consent', p)} />,
    ];
    return steps[formStep];
  };

  // ScanContext: computa campos alterados vs. original do QR
  const changedFields = qrSourceData ? getChangedFields(formData, qrSourceData) : new Set<string>();
  const scanCtx: ScanContextValue = {
    isFromScan: qrSourceData !== null,
    isModified: (section, key) => changedFields.has(`${section}.${key}`),
    changedCount: changedFields.size,
  };

  return (
    <PrivacyContext.Provider value={{ allowOnline, setAllowOnline }}>
    <ScanContext.Provider value={scanCtx}>
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-700 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-slate-800 leading-tight">Ficha Clínica Inteligente</h1>
            <p className="text-xs text-slate-400">Pré-consulta odontológica</p>
          </div>
          {appStep === 'summary' && (
            <span className="ml-auto text-xs bg-blue-100 text-blue-700 font-medium px-2.5 py-1 rounded-full">
              Resumo do Dentista
            </span>
          )}
          {returnToSummary && appStep === 'form' && (
            <button
              type="button"
              onClick={() => { setReturnToSummary(false); setAppStep('summary'); scrollTop(); }}
              className="ml-auto flex items-center gap-1.5 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium px-2.5 py-1 rounded-full transition-colors"
            >
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3">
                <path fillRule="evenodd" d="M7.707 3.293a1 1 0 010 1.414L5.414 7H13a1 1 0 110 2H5.414l2.293 2.293a1 1 0 11-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Voltar ao Resumo
            </button>
          )}
        </div>
      </header>

      {/* Banner QR scan ativo */}
      {scanCtx.isFromScan && appStep === 'form' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
          <div className="max-w-2xl mx-auto flex items-center gap-2 text-xs text-amber-800">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0 text-amber-500">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 2V5h1v1H5zm-2 7a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2 2v-1h1v1H5zm7-12a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1V4zm2 2V5h1v1h-1zM9 9a1 1 0 000 2h1a1 1 0 100-2H9zm4 0a1 1 0 000 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V9a1 1 0 10-2 0v1h-1V9zm1 4a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
            </svg>
            <span className="font-semibold">Ficha carregada de arquivo.</span>
            <span className="opacity-75">Revise e edite os dados. Campos alterados serão destacados.</span>
            {scanCtx.changedCount > 0 && (
              <span className="ml-auto font-semibold text-amber-700 bg-amber-200 px-2 py-0.5 rounded-full">
                {scanCtx.changedCount} alteração(ões)
              </span>
            )}
          </div>
        </div>
      )}

      {/* Progress */}
      {appStep === 'form' && (
        <StepIndicator currentStep={formStep} totalSteps={FORM_STEPS.length} stepNames={FORM_STEPS} />
      )}
      {appStep === 'review' && (
        <div className="bg-white border-b border-slate-200 px-4 py-3">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Revisão das Respostas</span>
            <span className="text-xs text-slate-400">Etapa final</span>
          </div>
        </div>
      )}

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-6">
        {renderStep()}

        {showNav && (
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={handleBack}
              className="px-6 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex-shrink-0">
              Voltar
            </button>
            <button type="button" onClick={handleNext} disabled={!canAdvance}
              className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition-colors ${
                canAdvance
                  ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-sm'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}>
              {nextLabel()}
            </button>
          </div>
        )}
      </main>
    </div>
    </ScanContext.Provider>
    </PrivacyContext.Provider>
  );
}
