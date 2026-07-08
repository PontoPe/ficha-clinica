import { useState } from 'react';
import { FormData } from '../types/form';
import { downloadFicha } from '../utils/fichaFile';
import { useScan } from '../contexts/ScanContext';
import { usePrivacy } from '../contexts/PrivacyContext';
import { generateSummary, SummaryItem, Severity } from '../utils/generateSummary';
import { useDrugInteractions, InteractionState } from '../hooks/useDrugInteractions';
import { DrugInteraction } from '../services/rxnav';
import { getMedicationEntries, MedEntry } from '../utils/medicationDatabase';
import { EnrichedMedInfo } from '../hooks/useDrugInteractions';
import {
  getProfileAlerts, evaluateAnesthetic, ANESTHETICS,
  EvaluationResult, AnestheticAlert, Anesthetic,
} from '../utils/anesthetics';
import Badge from './ui/Badge';
import { getASAClass, ASAClass, CONDITION_NOTES } from '../utils/asaClassification';
import { buildNarrativeText } from '../utils/buildNarrativeText';
import { printAnamneseOnly, printSummaryOnly } from '../utils/printAnamnese';
import { BulaAnalysisPanel } from './BulaAnalysisPanel';

interface Props {
  formData: FormData;
  onReset: () => void;
  onEditStep: (step: number) => void;
}

const severityDot: Record<Severity, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-400',
  low: 'bg-yellow-300',
  info: 'bg-sky-400',
};

const interactionDot: Record<DrugInteraction['severity'], string> = {
  high: 'bg-red-500',
  moderate: 'bg-amber-400',
  low: 'bg-yellow-300',
  unknown: 'bg-slate-300',
};

const interactionBadgeStyle: Record<DrugInteraction['severity'], string> = {
  high: 'bg-red-100 text-red-700 border border-red-200',
  moderate: 'bg-amber-100 text-amber-700 border border-amber-200',
  low: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
  unknown: 'bg-slate-100 text-slate-500 border border-slate-200',
};

const interactionBadgeLabel: Record<DrugInteraction['severity'], string> = {
  high: 'Alta',
  moderate: 'Moderada',
  low: 'Baixa',
  unknown: '—',
};

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin text-rose-500" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function AlertCard({ title, color, items, icon }: {
  title: string;
  color: string;
  items: SummaryItem[];
  icon: React.ReactNode;
}) {
  const borderMap: Record<string, string> = {
    red: 'border-red-200', amber: 'border-amber-200', blue: 'border-blue-200',
    teal: 'border-teal-200', purple: 'border-purple-200', slate: 'border-slate-200',
  };
  const headerMap: Record<string, string> = {
    red: 'bg-red-50 text-red-800', amber: 'bg-amber-50 text-amber-800',
    blue: 'bg-blue-50 text-blue-800', teal: 'bg-teal-50 text-teal-800',
    purple: 'bg-purple-50 text-purple-800', slate: 'bg-slate-50 text-slate-700',
  };
  return (
    <div className={`rounded-xl border ${borderMap[color]} overflow-hidden`}>
      <div className={`flex items-center gap-2 px-5 py-3 ${headerMap[color]}`}>
        <span className="flex-shrink-0">{icon}</span>
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="ml-auto text-xs font-normal opacity-70">{items.length} item(s)</span>
      </div>
      {items.length === 0 ? (
        <div className="px-5 py-4 text-sm text-slate-400 italic">Nenhum item identificado.</div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-3 px-5 py-3.5">
              <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${severityDot[item.severity]}`} />
              <span className="text-sm text-slate-700 flex-1 leading-relaxed">{item.text}</span>
              <Badge severity={item.severity} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Quadro de Medicamentos em Uso ─────────────────────────────────────────────
function MedicationsTableCard({
  entries,
  enrichedMeds = {},
  suggestions = {},
  rxnavPending = false,
}: {
  entries: MedEntry[];
  enrichedMeds?: Record<string, EnrichedMedInfo>;
  suggestions?: Record<string, string[]>;
  rxnavPending?: boolean;
}) {
  if (entries.length === 0) return null;

  return (
    <div className="rounded-xl border border-indigo-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 bg-indigo-50 text-indigo-800">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
          <path d="M3 3a1 1 0 011-1h1.586A2 2 0 017 2.586L8.414 4H15a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V3z" />
          <path d="M10 8a1 1 0 00-1 1v1H8a1 1 0 000 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V9a1 1 0 00-1-1z" />
        </svg>
        <h3 className="text-sm font-semibold">Medicamentos em Uso</h3>
        <span className="ml-auto text-xs font-normal opacity-70">{entries.length} medicamento(s)</span>
        {rxnavPending && (
          <span className="flex items-center gap-1 text-[11px] text-indigo-500 font-medium">
            <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
            </svg>
            Buscando bulas…
          </span>
        )}
      </div>

      {/* Tabela */}
      <div className="divide-y divide-slate-100">
        {entries.map(({ original, info, resolvedBrand }, i) => {
          const enriched = !info ? enrichedMeds[original] : null;
          const sugg = !info && !enriched ? (suggestions[original] ?? []) : [];
          const anvisaUrl = `https://consultas.anvisa.gov.br/#/bulario?nomeProduto=${encodeURIComponent(original.split(' ')[0].toUpperCase())}`;
          // Outros medicamentos do paciente — passados ao painel de análise de bula
          const otherMeds = entries.filter(e => e.original !== original).map(e => e.original);

          return (
            <div key={i} className={`px-5 py-4 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}`}>
              {/* Nome e badge de origem */}
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800 leading-snug">{original}</p>
                  {resolvedBrand && (
                    <p className="text-[11px] text-emerald-600 mt-0.5">
                      ↳ Princípio ativo: <span className="font-medium">{resolvedBrand}</span>
                      <span className="text-slate-400 ml-1">(via ANVISA)</span>
                    </p>
                  )}
                </div>
                {info ? (
                  <span className="text-[11px] font-medium bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                    {info.fn.split('—')[0].trim()}
                  </span>
                ) : enriched ? (
                  enriched.source === 'anvisa-brand' ? (
                    <span className="text-[11px] font-medium bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 flex items-center gap-1">
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-2.5 h-2.5"><path d="M8 1a7 7 0 100 14A7 7 0 008 1zm.75 3.75a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0v-3.5zM8 11a1 1 0 110-2 1 1 0 010 2z"/></svg>
                      via ANVISA
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 flex items-center gap-1">
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-2.5 h-2.5"><path d="M8 1a7 7 0 100 14A7 7 0 008 1zm.75 3.75a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0v-3.5zM8 11a1 1 0 110-2 1 1 0 010 2z"/></svg>
                      via RxNorm
                    </span>
                  )
                ) : (
                  <span className="text-[11px] font-medium bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full flex-shrink-0">
                    Não catalogado
                  </span>
                )}
              </div>

              {info ? (
                /* ── Catálogo local ── */
                <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Princípio ativo</span>
                  <span className="text-slate-600">{info.salt}</span>
                  <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Função clínica</span>
                  <span className="text-slate-600">{info.fn}</span>
                  <span className="text-amber-600 font-medium pt-0.5 whitespace-nowrap flex items-center gap-1">
                    <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3 flex-shrink-0">
                      <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                    </svg>
                    Cuidados
                  </span>
                  <span className="text-slate-700 leading-relaxed">{info.care}</span>
                </div>
              ) : enriched ? (
                /* ── Enriquecido via RxNorm ou ANVISA Brands ── */
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                    {enriched.resolvedBrand && (
                      <>
                        <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Princípio ativo</span>
                        <span className="text-emerald-700 font-medium">
                          {enriched.resolvedBrand}
                          <span className="ml-1.5 text-[10px] font-normal text-slate-400">(resolvido via ANVISA)</span>
                        </span>
                      </>
                    )}
                    {enriched.classId ? (
                      <>
                        <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Classe terapêutica</span>
                        <span className="text-slate-600">{enriched.fn}
                          <span className="ml-1 text-[10px] text-sky-500 font-mono">[ATC {enriched.classId}]</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Informação</span>
                        <span className="text-slate-600">{enriched.fn}</span>
                      </>
                    )}
                    <span className="text-amber-600 font-medium pt-0.5 whitespace-nowrap flex items-center gap-1">
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3 flex-shrink-0">
                        <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                      Cuidados
                    </span>
                    <span className="text-slate-700 leading-relaxed">{enriched.care}</span>
                    <span className="text-slate-400 font-medium pt-0.5 whitespace-nowrap">Bula completa</span>
                    <a href={anvisaUrl} target="_blank" rel="noopener noreferrer"
                      className="text-sky-600 hover:underline text-xs">
                      Consultar no Bulário ANVISA ↗
                    </a>
                  </div>
                  {/* Análise detalhada via bula PDF */}
                  <BulaAnalysisPanel drugName={original} otherMedications={otherMeds} />
                </div>
              ) : (
                /* ── Não encontrado em nenhuma fonte ── */
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500">
                    Medicamento não encontrado no catálogo local nem no RxNorm.
                    {sugg.length > 0 && (
                      <span className="text-slate-500"> Você quis dizer: <span className="font-medium text-slate-700">{sugg.join(', ')}</span>?</span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <a href={anvisaUrl} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-sky-600 font-medium hover:underline">
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3">
                        <path d="M8.75 2.75a.75.75 0 00-1.5 0v5.69L5.03 6.22a.75.75 0 00-1.06 1.06l3.5 3.5a.75.75 0 001.06 0l3.5-3.5a.75.75 0 00-1.06-1.06L8.75 8.44V2.75z"/>
                        <path d="M3.5 9.75a.75.75 0 00-1.5 0v1.5A2.75 2.75 0 004.75 14h6.5A2.75 2.75 0 0014 11.25v-1.5a.75.75 0 00-1.5 0v1.5c0 .69-.56 1.25-1.25 1.25h-6.5c-.69 0-1.25-.56-1.25-1.25v-1.5z"/>
                      </svg>
                      Buscar bula no ANVISA
                    </a>
                  </div>
                  {/* Análise detalhada via bula PDF — principal caso de uso */}
                  <BulaAnalysisPanel drugName={original} otherMedications={otherMeds} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Avaliação Anestésica ──────────────────────────────────────────────────────
const alertSeverityStyle: Record<AnestheticAlert['severity'], string> = {
  high:     'bg-red-50 border-red-200 text-red-800',
  moderate: 'bg-amber-50 border-amber-200 text-amber-800',
  low:      'bg-yellow-50 border-yellow-200 text-yellow-800',
};
const alertDot: Record<AnestheticAlert['severity'], string> = {
  high: 'bg-red-500', moderate: 'bg-amber-400', low: 'bg-yellow-300',
};
const evalStatusStyle: Record<EvaluationResult['status'], string> = {
  safe:    'bg-emerald-100 text-emerald-800 border-emerald-300',
  caution: 'bg-amber-100 text-amber-800 border-amber-300',
  avoid:   'bg-red-100 text-red-800 border-red-300',
};
const evalStatusLabel: Record<EvaluationResult['status'], string> = {
  safe:    '✓ Sem restrições',
  caution: '⚠ Usar com precauções',
  avoid:   '✕ Não recomendado',
};
const evalResultBg: Record<EvaluationResult['status'], string> = {
  safe:    'bg-emerald-50 text-emerald-800 border border-emerald-200',
  caution: 'bg-amber-50 text-amber-800 border border-amber-200',
  avoid:   'bg-red-50 text-red-800 border border-red-200',
};

/** Retorna as classes CSS para o chip do conservante conforme risco do paciente */
function preservativeChipCls(a: Anesthetic, sulfiteHighRisk: boolean, sulfiteMidRisk: boolean): string {
  if (a.preservative === 'none') return 'bg-emerald-100 text-emerald-700';
  if (sulfiteHighRisk)           return 'bg-red-100 text-red-700';
  if (sulfiteMidRisk)            return 'bg-amber-100 text-amber-700';
  return 'bg-amber-50 text-amber-600 border border-amber-200';
}

function AnestheticCard({ formData }: { formData: FormData }) {
  const [selectedId, setSelectedId] = useState<string>('');

  const profileAlerts = getProfileAlerts(formData);
  const evaluation    = selectedId ? evaluateAnesthetic(selectedId, formData) : null;

  const highCount = profileAlerts.filter(a => a.severity === 'high').length;

  // Risco ao metabissulfito
  const gh = formData.generalHealth;
  const sulfiteAllergyFlag: boolean =
    !!formData.medications.hasAllergies &&
    /sulfito|sulfite|bisulfito|metabissulfito/.test((formData.medications.allergiesList ?? '').toLowerCase());
  const sulfiteHighRisk: boolean = !!gh.asthma || sulfiteAllergyFlag;
  const sulfiteMidRisk: boolean  = !!gh.breathingDifficulty && !gh.asthma;

  return (
    <div className="rounded-xl border border-cyan-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 bg-cyan-50 text-cyan-800">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
          <path d="M10.75 3.75a.75.75 0 00-1.5 0v5.5h-5.5a.75.75 0 000 1.5h5.5v5.5a.75.75 0 001.5 0v-5.5h5.5a.75.75 0 000-1.5h-5.5v-5.5z" />
        </svg>
        <h3 className="text-sm font-semibold">Avaliação Anestésica</h3>
        {profileAlerts.length > 0 && (
          <span className="ml-auto text-xs font-normal opacity-70">
            {highCount > 0
              ? `${highCount} restrição(ões) crítica(s)`
              : `${profileAlerts.length} consideração(ões)`}
          </span>
        )}
      </div>

      {/* Considerações gerais do perfil */}
      <div className="p-4 border-b border-cyan-100">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">
          Considerações gerais para este paciente
        </p>
        {profileAlerts.length > 0 ? (
          <div className="space-y-2">
            {profileAlerts.map((alert, i) => (
              <div
                key={i}
                className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs leading-relaxed ${alertSeverityStyle[alert.severity]}`}
              >
                <div className={`w-2 h-2 rounded-full mt-0.5 flex-shrink-0 ${alertDot[alert.severity]}`} />
                <span>{alert.text}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-emerald-500 text-base">✓</span>
            <p className="text-sm text-emerald-700">
              Nenhuma restrição anestésica identificada no perfil geral deste paciente.
            </p>
          </div>
        )}
      </div>

      {/* Seletor de anestésico */}
      <div className="p-4 border-b border-slate-100">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Avaliar anestésico específico
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ANESTHETICS.map(a => {
            const ev        = evaluateAnesthetic(a.id, formData);
            const hasHigh   = ev?.alerts.some(al => al.severity === 'high');
            const hasMod    = ev?.alerts.some(al => al.severity === 'moderate');
            const chipColor = hasHigh
              ? 'bg-red-100 text-red-600'
              : hasMod
              ? 'bg-amber-100 text-amber-700'
              : 'bg-emerald-100 text-emerald-700';
            const chipIcon  = hasHigh ? '✕' : hasMod ? '⚠' : '✓';
            const isSelected = selectedId === a.id;

            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedId(isSelected ? '' : a.id)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-all text-xs ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-50 ring-1 ring-cyan-300'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-700 leading-snug">{a.name}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${chipColor}`}>
                    {chipIcon}
                  </span>
                </div>
                <p className="text-slate-400 mt-0.5 text-[11px]">{a.brands}</p>
                {/* Chips de composição */}
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-medium">
                    {a.saltName.split(' ')[0]}
                  </span>
                  {a.vasoconstrictor === 'none' ? (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-medium">
                      Sem VC
                    </span>
                  ) : (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 font-medium">
                      {a.vasoconstrictor === 'epinephrine' ? `Epi ${a.vcConc}` : 'Felipressina'}
                    </span>
                  )}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${preservativeChipCls(a, sulfiteHighRisk, sulfiteMidRisk)}`}>
                    {a.preservative === 'none' ? 'Sem sulfito' : '⚠ Sulfito'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Resultado da avaliação */}
      {evaluation ? (
        <div className="p-4 space-y-3">
          {/* Status badge */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border ${evalStatusStyle[evaluation.status]}`}>
              {evalStatusLabel[evaluation.status]}
            </span>
            <span className="text-xs text-slate-500 font-medium">{evaluation.anesthetic.name}</span>
          </div>

          {/* Composição farmacológica */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
              Composição
            </p>
            <div className="grid grid-cols-3 gap-2">
              {/* Sal anestésico */}
              <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                <p className="text-[10px] font-semibold text-blue-600 uppercase tracking-wide mb-1">Sal</p>
                <p className="text-[11px] text-blue-900 font-medium leading-snug">{evaluation.anesthetic.saltName}</p>
              </div>
              {/* Vasoconstritor */}
              <div className={`p-2.5 rounded-lg border ${evaluation.anesthetic.vasoconstrictor === 'none' ? 'bg-slate-50 border-slate-200' : 'bg-orange-50 border-orange-200'}`}>
                <p className={`text-[10px] font-semibold uppercase tracking-wide mb-1 ${evaluation.anesthetic.vasoconstrictor === 'none' ? 'text-slate-500' : 'text-orange-600'}`}>
                  Vasoconstritor
                </p>
                <p className={`text-[11px] font-medium leading-snug ${evaluation.anesthetic.vasoconstrictor === 'none' ? 'text-slate-500' : 'text-orange-900'}`}>
                  {evaluation.anesthetic.vcName}
                </p>
              </div>
              {/* Conservante */}
              <div className={`p-2.5 rounded-lg border ${
                evaluation.anesthetic.preservative === 'none'
                  ? 'bg-emerald-50 border-emerald-200'
                  : sulfiteHighRisk
                  ? 'bg-red-50 border-red-300'
                  : sulfiteMidRisk
                  ? 'bg-amber-50 border-amber-300'
                  : 'bg-amber-50 border-amber-200'
              }`}>
                <p className={`text-[10px] font-semibold uppercase tracking-wide mb-1 ${
                  evaluation.anesthetic.preservative === 'none'
                    ? 'text-emerald-600'
                    : sulfiteHighRisk ? 'text-red-600'
                    : 'text-amber-600'
                }`}>
                  Conservante
                </p>
                <p className={`text-[11px] font-medium leading-snug ${
                  evaluation.anesthetic.preservative === 'none'
                    ? 'text-emerald-900'
                    : sulfiteHighRisk ? 'text-red-900'
                    : 'text-amber-900'
                }`}>
                  {evaluation.anesthetic.preservativeName}
                </p>
              </div>
            </div>
          </div>

          {/* Alertas específicos */}
          {evaluation.alerts.length > 0 && (
            <div className="space-y-2">
              {evaluation.alerts.map((alert, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs leading-relaxed ${alertSeverityStyle[alert.severity]}`}
                >
                  <div className={`w-2 h-2 rounded-full mt-0.5 flex-shrink-0 ${alertDot[alert.severity]}`} />
                  <span>{alert.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Nota de dose máxima de epinefrina */}
          {evaluation.maxEpiNote && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-800">
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 flex-shrink-0 mt-0.5">
                <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              <span className="font-semibold">{evaluation.maxEpiNote}</span>
            </div>
          )}

          {/* Recomendação final */}
          <div className={`p-3 rounded-lg text-xs font-medium leading-relaxed ${evalResultBg[evaluation.status]}`}>
            {evaluation.recommendation}
          </div>

          {/* Nota clínica do anestésico */}
          <p className="text-[11px] text-slate-400 leading-relaxed">{evaluation.anesthetic.note}</p>
        </div>
      ) : (
        <div className="px-5 py-4 text-xs text-slate-400 italic">
          Selecione um anestésico acima para ver a avaliação personalizada para este paciente.
        </div>
      )}
    </div>
  );
}

function DrugInteractionsCard({ state }: { state: InteractionState }) {
  if (state.status === 'idle') return null;

  const { interactions, rxnavPending, rxnavError } = state;
  const highCount = interactions.filter(i => i.severity === 'high').length;
  const moderateCount = interactions.filter(i => i.severity === 'moderate').length;
  const hasLocal = interactions.some(i => i.source === 'Base clínica — Odontologia');
  const hasApi = interactions.some(i => i.source !== 'Base clínica — Odontologia');

  return (
    <div className="rounded-xl border border-rose-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 bg-rose-50 text-rose-800">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
          <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11 4a1 1 0 10-2 0v4a1 1 0 102 0V7zm-3 1a1 1 0 10-2 0v3a1 1 0 102 0V8zM8 9a1 1 0 00-2 0v2a1 1 0 102 0V9z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-semibold">Interações Medicamentosas</h3>
        {rxnavPending && (
          <span className="flex items-center gap-1.5 ml-1">
            <Spinner />
            <span className="text-xs font-normal text-rose-600">Verificando RxNav…</span>
          </span>
        )}
        {!rxnavPending && interactions.length > 0 && (
          <span className="ml-auto text-xs font-normal opacity-70">{interactions.length} alerta(s)</span>
        )}
      </div>

      {/* Banner de severidade */}
      {interactions.length > 0 && (highCount > 0 || moderateCount > 0) && (
        <div className="px-5 py-2.5 bg-red-50 border-b border-red-100 flex gap-3 text-xs">
          {highCount > 0 && (
            <span className="text-red-700 font-semibold">⚠ {highCount} alerta(s) de alta severidade</span>
          )}
          {moderateCount > 0 && (
            <span className="text-amber-700 font-medium">{moderateCount} moderado(s)</span>
          )}
        </div>
      )}

      {/* Lista de interações */}
      {interactions.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {interactions.map((item, i) => (
            <li key={i} className="px-5 py-3.5 flex items-start gap-3">
              <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${interactionDot[item.severity]}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <p className="text-sm font-medium text-slate-700">
                    {item.drug1} <span className="text-slate-400">→</span> {item.drug2}
                  </p>
                  {item.source === 'Base clínica — Odontologia' && (
                    <span className="text-[10px] font-medium bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Base local</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
              </div>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${interactionBadgeStyle[item.severity]}`}>
                {interactionBadgeLabel[item.severity]}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Sem alertas após carregar tudo */}
      {!rxnavPending && interactions.length === 0 && (
        <div className="px-5 py-4 flex items-center gap-2">
          <span className="text-emerald-500 text-lg">✓</span>
          <p className="text-sm text-emerald-700">
            Nenhuma interação identificada com os medicamentos declarados.
          </p>
        </div>
      )}

      {/* Rodapé */}
      <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
        {state.onlineDisabled && (
          <span className="text-slate-500">
            Somente base local — ative “consultas online” em Privacidade para verificar no RxNav.
          </span>
        )}
        {hasLocal && <span>Base clínica odontológica</span>}
        {rxnavError && (
          <span className="text-amber-500">RxNav indisponível — verificar em rxnav.nlm.nih.gov</span>
        )}
        {hasApi && state.dentalDrugsFound.length > 0 && (
          <span>RxNav: {state.dentalDrugsFound.join(', ')}</span>
        )}
        {state.notFound.length > 0 && (
          <span className="text-amber-500">Não encontrado no RxNorm: {state.notFound.join(', ')}</span>
        )}
        {(hasLocal || hasApi) && (
          <span className="ml-auto">
            {hasLocal && hasApi ? 'Base local + RxNav · NLM/NIH' : hasApi ? 'RxNav · NLM/NIH' : 'Base clínica local'}
          </span>
        )}
      </div>
    </div>
  );
}

function QuestionCard({ questions }: { questions: string[] }) {
  return (
    <div className="rounded-xl border border-purple-200 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 bg-purple-50 text-purple-800">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.061-1.061 3 3 0 112.871 5.026v.345a.75.75 0 01-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 108.94 6.94zM10 15a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-semibold">Perguntas Sugeridas para a Consulta</h3>
      </div>
      <ul className="divide-y divide-slate-100">
        {questions.map((q, i) => (
          <li key={i} className="flex items-start gap-3 px-5 py-3.5">
            <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
            <span className="text-sm text-slate-700 leading-relaxed">{q}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const EDIT_STEPS: { label: string; icon: React.ReactNode; hint: (fd: FormData) => string }[] = [
  {
    label: 'Identificação',
    icon: <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />,
    hint: fd => fd.identification.fullName || 'Nome, contato, profissão',
  },
  {
    label: 'Queixa Principal',
    icon: <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.061-1.061 3 3 0 112.871 5.026v.345a.75.75 0 01-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 108.94 6.94zM10 15a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />,
    hint: fd => fd.mainComplaint.motivation
      ? fd.mainComplaint.motivation.slice(0, 48) + (fd.mainComplaint.motivation.length > 48 ? '…' : '')
      : 'Motivo da consulta, dor',
  },
  {
    label: 'Saúde Geral',
    icon: <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />,
    hint: fd => {
      const gh = fd.generalHealth;
      const flags = [
        gh.hypertension && 'Hipertensão',
        gh.diabetes && 'Diabetes',
        gh.heartDisease && 'Cardiopatia',
        gh.epilepsy && 'Epilepsia',
      ].filter(Boolean);
      return flags.length ? flags.join(', ') : 'Condições sistêmicas';
    },
  },
  {
    label: 'Medicamentos',
    icon: <><path d="M3 3a1 1 0 011-1h1.586A2 2 0 017 2.586L8.414 4H15a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V3z" /><path d="M10 8a1 1 0 00-1 1v1H8a1 1 0 000 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V9a1 1 0 00-1-1z" /></>,
    hint: fd => fd.medications.takesMedications && fd.medications.medicationsList
      ? fd.medications.medicationsList.slice(0, 48) + (fd.medications.medicationsList.length > 48 ? '…' : '')
      : 'Medicamentos e alergias',
  },
  {
    label: 'Histórico Odonto.',
    icon: <path fillRule="evenodd" d="M9.661 2.237a.531.531 0 01.678 0 11.947 11.947 0 007.078 2.749.5.5 0 01.479.425c.069.52.104 1.05.104 1.589 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 01-.332 0C5.26 16.563 2 12.162 2 7c0-.538.035-1.069.104-1.589a.5.5 0 01.48-.425 11.947 11.947 0 007.077-2.749z" clipRule="evenodd" />,
    hint: fd => {
      const dh = fd.dentalHistory;
      const items = [
        dh.hasImplants && 'Implantes',
        dh.hasOrthodontics && 'Ortodontia',
        dh.hadBadExperience && 'Exp. negativa',
      ].filter(Boolean);
      return items.length ? items.join(', ') : 'Visitas, tratamentos anteriores';
    },
  },
  {
    label: 'Sintomas Bucais',
    icon: <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />,
    hint: fd => {
      const os = fd.oralSymptoms;
      const items = [
        os.gumBleeding && 'Sangramento',
        os.sensitivity && 'Sensibilidade',
        os.bruxism && 'Bruxismo',
        os.painWhenChewing && 'Dor ao mastigar',
      ].filter(Boolean);
      return items.length ? items.join(', ') : 'Sintomas e queixas bucais';
    },
  },
  {
    label: 'Estética',
    icon: <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />,
    hint: fd => fd.aesthetics.satisfiedWithSmile === false
      ? `Melhorar: ${(fd.aesthetics.wantsToImprove ?? []).join(', ') || 'sorriso'}`
      : 'Expectativas estéticas',
  },
  {
    label: 'Preferências',
    icon: <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />,
    hint: fd => {
      const cp = fd.carePreferences;
      return cp.fearsTreatment ? 'Tem medo do tratamento' : 'Comunicação e preferências';
    },
  },
  {
    label: 'Consentimento',
    icon: <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />,
    hint: fd => fd.consent.agreed ? 'Consentimento confirmado' : 'Pendente de confirmação',
  },
];

// ── IMC ───────────────────────────────────────────────────────────────────────
interface BMIResult { value: number; label: string; chipColor: string; textColor: string }

function calcBMI(weight: string, height: string): BMIResult | null {
  const w = parseFloat(weight);
  const h = parseFloat(height);
  if (!w || !h || w <= 0 || h <= 0) return null;
  const hm  = h / 100;
  const raw = w / (hm * hm);
  const value = Math.round(raw * 10) / 10;
  if (raw < 18.5) return { value, label: 'Abaixo do peso',  chipColor: 'bg-sky-100 text-sky-700 border-sky-200',     textColor: 'text-sky-700'    };
  if (raw < 25)   return { value, label: 'Peso normal',     chipColor: 'bg-emerald-100 text-emerald-700 border-emerald-200', textColor: 'text-emerald-700' };
  if (raw < 30)   return { value, label: 'Sobrepeso',       chipColor: 'bg-amber-100 text-amber-700 border-amber-200',  textColor: 'text-amber-700'  };
  if (raw < 35)   return { value, label: 'Obesidade I',     chipColor: 'bg-orange-100 text-orange-700 border-orange-200', textColor: 'text-orange-700' };
  if (raw < 40)   return { value, label: 'Obesidade II',    chipColor: 'bg-red-100 text-red-700 border-red-200',       textColor: 'text-red-700'    };
  return             { value, label: 'Obesidade III',    chipColor: 'bg-red-200 text-red-800 border-red-300',       textColor: 'text-red-800'    };
}

// ── Classificação ASA ─────────────────────────────────────────────────────────
const ASA_COLORS: Record<ASAClass, {
  border: string; header: string; badge: string; pill: string; desc: string; tag: string;
}> = {
  I:   { border: 'border-emerald-200', header: 'bg-emerald-50 text-emerald-800', badge: 'bg-emerald-100 text-emerald-700 border-emerald-300', pill: 'bg-emerald-500', desc: 'text-emerald-700', tag: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  II:  { border: 'border-amber-200',   header: 'bg-amber-50 text-amber-800',     badge: 'bg-amber-100 text-amber-700 border-amber-300',     pill: 'bg-amber-400',   desc: 'text-amber-700',   tag: 'bg-amber-50 text-amber-700 border-amber-200'   },
  III: { border: 'border-orange-200',  header: 'bg-orange-50 text-orange-800',   badge: 'bg-orange-100 text-orange-700 border-orange-300',   pill: 'bg-orange-500',  desc: 'text-orange-700',  tag: 'bg-orange-50 text-orange-700 border-orange-200' },
  IV:  { border: 'border-red-200',     header: 'bg-red-50 text-red-800',         badge: 'bg-red-100 text-red-700 border-red-300',           pill: 'bg-red-600',     desc: 'text-red-700',     tag: 'bg-red-50 text-red-700 border-red-200'         },
};

const ASA_LABEL: Record<ASAClass, string> = {
  I:   'Paciente saudável',
  II:  'Doença sistêmica leve',
  III: 'Doença sistêmica grave',
  IV:  'Risco de vida',
};

function ASACard({ formData }: { formData: FormData }) {
  const asa = getASAClass(formData);
  const c   = ASA_COLORS[asa.class];

  return (
    <div className={`rounded-xl border ${c.border} overflow-hidden`}>
      {/* Header */}
      <div className={`flex items-center gap-2 px-5 py-3 ${c.header}`}>
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-11.25a.75.75 0 00-1.5 0v2.5h-2.5a.75.75 0 000 1.5h2.5v2.5a.75.75 0 001.5 0v-2.5h2.5a.75.75 0 000-1.5h-2.5v-2.5z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-semibold">Classificação ASA</h3>
        <span className="ml-auto text-xs font-normal opacity-70">American Society of Anesthesiologists</span>
      </div>

      {/* Badge + descrição */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center gap-4 mb-4">
          <div className={`w-[4.5rem] h-[4.5rem] rounded-2xl border-2 flex flex-col items-center justify-center flex-shrink-0 ${c.badge}`}>
            <span className="text-[10px] font-bold opacity-60 leading-none mb-0.5 uppercase tracking-wide">ASA</span>
            <span className="text-3xl font-black leading-none">{asa.class}</span>
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-800 leading-snug">{ASA_LABEL[asa.class]}</p>
            <p className={`text-xs leading-relaxed mt-1 ${c.desc}`}>{asa.description}</p>
          </div>
        </div>

        {/* ── Justificativa clínica (sempre visível) ── */}
        <div className={`rounded-lg px-4 py-3 mb-4 border ${c.border} bg-white`}>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
              <path fillRule="evenodd" d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM0 8a8 8 0 1116 0A8 8 0 010 8zm9 3a1 1 0 11-2 0 1 1 0 012 0zm-.25-6.25a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0v-3.5z" clipRule="evenodd" />
            </svg>
            Por que ASA {asa.class}?
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">{asa.rationale}</p>
        </div>

        {/* ── Fatores determinantes com notas clínicas ── */}
        {asa.reasons.length > 0 ? (
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Fatores determinantes ({asa.reasons.length})
            </p>
            <div className="space-y-2">
              {asa.reasons.map((r, i) => {
                const note = CONDITION_NOTES[r];
                return (
                  <div key={i} className={`rounded-lg border px-3 py-2.5 ${c.border}`}>
                    <p className={`text-xs font-semibold mb-0.5 ${c.desc}`}>{r}</p>
                    {note && (
                      <p className="text-xs text-slate-600 leading-relaxed">{note}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-emerald-500 text-lg">✓</span>
            <p className="text-sm text-emerald-700">
              Nenhuma condição sistêmica identificada no questionário.
            </p>
          </div>
        )}
      </div>

      <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-400 leading-relaxed">
        Sugestão baseada nas respostas do questionário. Confirmar com anamnese e exame clínico presencial.
      </div>
    </div>
  );
}

// ── Privacidade: consentimento para consultas online ─────────────────────────
function PrivacyCard() {
  const { allowOnline, setAllowOnline } = usePrivacy();

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 bg-slate-50 border-b border-slate-200">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-slate-500 flex-shrink-0">
          <path fillRule="evenodd" d="M10 1l6 2.5V9c0 3.9-2.6 7.5-6 8.5-3.4-1-6-4.6-6-8.5V3.5L10 1zm0 5a2 2 0 00-1 3.732V12a1 1 0 102 0v-2.268A2 2 0 0010 6z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-semibold text-slate-700">Privacidade — consultas online</h3>
      </div>
      <div className="p-5">
        <label className="flex items-start gap-3 cursor-pointer">
          <span className="relative inline-flex flex-shrink-0 mt-0.5">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={allowOnline}
              onChange={e => setAllowOnline(e.target.checked)}
            />
            <span className="w-10 h-6 rounded-full bg-slate-300 peer-checked:bg-blue-600 transition-colors" />
            <span className="absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
          </span>
          <span className="min-w-0">
            <span className="text-sm font-medium text-slate-700">
              Permitir verificação online de medicamentos e análise de bula por IA
            </span>
            <span className="block text-xs text-slate-500 leading-relaxed mt-1">
              {allowOnline ? (
                <>
                  <strong className="text-amber-600">Ativado.</strong> Nomes de medicamentos são enviados ao
                  RxNav (NLM/NIH) e, na análise de bula, o PDF é enviado à API da Anthropic (Claude).
                </>
              ) : (
                <>
                  <strong className="text-emerald-600">Desativado.</strong> Nenhum dado do paciente sai deste
                  dispositivo. As interações usam apenas a base clínica local (offline).
                </>
              )}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}

// ── Exportar ficha para arquivo local (criptografado com PIN) ─────────────────
function ExportFichaCard({ formData }: { formData: FormData }) {
  const [done, setDone] = useState(false);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleDownload() {
    setBusy(true);
    try {
      await downloadFicha(formData, pin.trim() || undefined);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } finally {
      setBusy(false);
    }
  }

  const trimmed = pin.trim();
  const encrypted = trimmed.length > 0;
  // PIN curto cai em força bruta offline mesmo com PBKDF2 — exigir ≥ 6
  const pinTooShort = encrypted && trimmed.length < 6;

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 bg-slate-50 border-b border-slate-200">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-slate-500 flex-shrink-0">
          <path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v6.638l1.96-2.158a.75.75 0 111.08 1.04l-3.25 3.5a.75.75 0 01-1.08 0l-3.25-3.5a.75.75 0 111.08-1.04l1.96 2.158V3.75A.75.75 0 0110 3zm-5 12a1 1 0 100 2h10a1 1 0 100-2H5z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-semibold text-slate-700">Salvar ficha em arquivo</h3>
      </div>
      <div className="flex items-start gap-5 p-5">
        <div className="flex-shrink-0 w-[72px] h-[72px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
          <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-slate-400" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-700 mb-1">
            Baixe um arquivo desta ficha
          </p>
          <p className="text-xs text-slate-500 leading-relaxed mb-3">
            Gerado localmente — nada é enviado pela internet. Defina um PIN para
            criptografar o arquivo (AES-256); será pedido ao reabrir.
          </p>

          {/* PIN opcional (recomendado) — mínimo 6 caracteres */}
          <div className="flex gap-2 mb-2 max-w-xs">
            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder="PIN — mín. 6 caracteres (recomendado)"
              className={`flex-1 text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 ${
                pinTooShort
                  ? 'border-amber-300 focus:ring-amber-400'
                  : 'border-slate-200 focus:ring-blue-400'
              }`}
            />
          </div>
          {pinTooShort && (
            <p className="text-[11px] text-amber-600 mb-2">
              PIN muito curto — use pelo menos 6 caracteres. Uma palavra + números é fácil de lembrar e bem mais difícil de quebrar.
            </p>
          )}

          <button
            type="button"
            onClick={handleDownload}
            disabled={busy || pinTooShort}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-all disabled:opacity-50 ${
              done
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {done ? (
              <>
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                  <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                </svg>
                Arquivo baixado!
              </>
            ) : (
              <>
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                  <path d="M8 1a.75.75 0 01.75.75v6.19l1.72-1.72a.75.75 0 111.06 1.06l-3 3a.75.75 0 01-1.06 0l-3-3a.75.75 0 011.06-1.06l1.72 1.72V1.75A.75.75 0 018 1zM3 11a1 1 0 011 1v1h8v-1a1 1 0 112 0v1.5A1.5 1.5 0 0112.5 15h-9A1.5 1.5 0 012 13.5V12a1 1 0 011-1z" />
                </svg>
                {encrypted ? 'Baixar ficha criptografada' : 'Baixar ficha (.json)'}
              </>
            )}
          </button>
          {!encrypted && (
            <p className="text-[11px] text-amber-600 mt-2 flex items-center gap-1">
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3 flex-shrink-0">
                <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l4.28 7.425c.673 1.167-.17 2.625-1.516 2.625H2.72c-1.347 0-2.189-1.458-1.515-2.625l4.28-7.425zM8 5.75a.75.75 0 01.75.75v2a.75.75 0 01-1.5 0v-2A.75.75 0 018 5.75zm0 6a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              Sem PIN, o arquivo fica legível em texto puro (dados sensíveis).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Texto para Prontuário ─────────────────────────────────────────────────────
function NarrativeTextCard({ formData }: { formData: FormData }) {
  const [copied, setCopied] = useState(false);
  const text = buildNarrativeText(formData);

  function copyText() {
    navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="rounded-xl border border-slate-300 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 bg-slate-700 text-white">
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0 opacity-80">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-semibold">Texto para Prontuário Eletrônico</h3>
        <span className="ml-auto text-xs opacity-60">Copie e cole na ficha do paciente</span>
      </div>

      {/* Área de texto */}
      <div className="relative bg-slate-50">
        <pre className="p-4 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-mono overflow-x-auto max-h-72 overflow-y-auto">
          {text}
        </pre>
        {/* Fade na borda inferior indicando que há mais conteúdo */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-slate-50 to-transparent" />
      </div>

      {/* Rodapé com botão copiar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-white border-t border-slate-200">
        <p className="text-xs text-slate-400">
          Gerado a partir das respostas do questionário. Revise antes de registrar.
        </p>
        <button
          type="button"
          onClick={copyText}
          className={`flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg transition-all flex-shrink-0 ${
            copied
              ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
              : 'bg-slate-700 text-white hover:bg-slate-800'
          }`}
        >
          {copied ? (
            <>
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 01.208 1.04l-5 7.5a.75.75 0 01-1.154.114l-3-3a.75.75 0 011.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 011.04-.207z" clipRule="evenodd" />
              </svg>
              Copiado!
            </>
          ) : (
            <>
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M4 2a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V2z" />
                <path d="M2 4a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-1h-2v1H2V6h1V4H2z" />
              </svg>
              Copiar texto
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function DoctorSummary({ formData, onReset, onEditStep }: Props) {
  const summary = generateSummary(formData);
  const { allowOnline } = usePrivacy();
  const drugState = useDrugInteractions(formData, allowOnline);
  const { identification: id, medications: med } = formData;
  const { isFromScan, changedCount, isModified } = useScan();

  const medEntries = med.takesMedications && med.medicationsList.trim()
    ? getMedicationEntries(med.medicationsList)
    : [];

  const totalAlerts  = summary.medicalAlerts.length + summary.dentalAlerts.length;
  const highPriority = [...summary.medicalAlerts, ...summary.dentalAlerts].filter(a => a.severity === 'high').length;
  const bmi          = calcBMI(id.weight, id.height);

  return (
    <div className="space-y-4 pb-6">
      {/* Cabeçalho */}
      <div className="bg-blue-700 rounded-xl p-5 text-white">
        <div className="flex items-center gap-2 mb-1">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 opacity-80">
            <path d="M10 9a3 3 0 100-6 3 3 0 000 6zM6 8a2 2 0 11-4 0 2 2 0 014 0zM1.49 15.326a.78.78 0 01-.358-.442 3 3 0 014.308-3.516 6.484 6.484 0 00-1.905 3.959c-.023.222-.014.442.025.654a4.97 4.97 0 01-2.07-.655zM16.44 15.98a4.97 4.97 0 002.07-.654.78.78 0 00.357-.442 3 3 0 00-4.308-3.517 6.484 6.484 0 011.907 3.96 2.32 2.32 0 01-.026.654zM18 8a2 2 0 11-4 0 2 2 0 014 0zM5.304 16.19a.844.844 0 01-.277-.71 5 5 0 019.947 0 .843.843 0 01-.277.71A6.975 6.975 0 0110 18a6.974 6.974 0 01-4.696-1.81z" />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-wide opacity-80">Resumo para o Dentista</span>
        </div>
        <h2 className="text-xl font-bold">{id.fullName || 'Paciente'}</h2>
        {id.birthDate && (
          <p className="text-sm text-blue-200 mt-0.5">
            {new Date(id.birthDate + 'T12:00:00').toLocaleDateString('pt-BR')}
            {id.profession && ` · ${id.profession}`}
          </p>
        )}
        {(id.phone || id.email) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            {id.phone && (
              <span className="flex items-center gap-1 text-sm text-blue-100">
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 opacity-70 flex-shrink-0">
                  <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
                </svg>
                {id.phone}
              </span>
            )}
            {id.email && (
              <span className="flex items-center gap-1 text-sm text-blue-100">
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 opacity-70 flex-shrink-0">
                  <path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z" />
                  <path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z" />
                </svg>
                {id.email}
              </span>
            )}
            {id.preferredContact && (
              <span className="text-xs bg-white/20 border border-white/30 text-white font-semibold px-2 py-0.5 rounded-full">
                {{ whatsapp: 'WhatsApp', email: 'E-mail', phone: 'Telefone', sms: 'SMS' }[id.preferredContact] ?? id.preferredContact}
              </span>
            )}
          </div>
        )}
        {(id.weight || id.height) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {id.weight && (
              <span className="text-xs bg-blue-600 border border-blue-500 text-blue-100 px-2.5 py-0.5 rounded-full">
                {id.weight} kg
              </span>
            )}
            {id.height && (
              <span className="text-xs bg-blue-600 border border-blue-500 text-blue-100 px-2.5 py-0.5 rounded-full">
                {id.height} cm
              </span>
            )}
            {bmi && (
              <span className="text-xs bg-white/20 border border-white/30 text-white font-semibold px-2.5 py-0.5 rounded-full">
                IMC {bmi.value} · {bmi.label}
              </span>
            )}
          </div>
        )}
        {totalAlerts > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {highPriority > 0 && (
              <span className="bg-red-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                {highPriority} alerta(s) crítico(s)
              </span>
            )}
            <span className="bg-blue-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full border border-blue-500">
              {totalAlerts} alerta(s) total
            </span>
            {drugState.interactions.filter(i => i.severity === 'high').length > 0 && (
              <span className="bg-rose-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                ⚠ Interação medicamentosa crítica
              </span>
            )}
          </div>
        )}
      </div>

      {/* Banner de alterações via QR */}
      {isFromScan && changedCount > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 flex items-center gap-3">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 text-amber-500 flex-shrink-0">
            <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-800">
              {changedCount} campo(s) alterado(s) desde o último QR
            </p>
            <p className="text-xs text-amber-700 opacity-80">
              Campos modificados pelo paciente estão destacados em amarelo no formulário.
              {isModified('medications','medicationsList') || isModified('medications','allergiesList')
                ? ' ⚠ Medicamentos ou alergias foram alterados — revisar interações.' : ''}
            </p>
          </div>
        </div>
      )}

      {/* Resumo rápido */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 bg-slate-50 border-b border-slate-200">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-slate-500">
            <path fillRule="evenodd" d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 10.5a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5a.75.75 0 01-.75-.75zM2 10a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 10z" clipRule="evenodd" />
          </svg>
          <h3 className="text-sm font-semibold text-slate-700">Resumo em 30 segundos</h3>
        </div>
        <div className="px-5 py-4 space-y-3">
          <p className="text-sm text-slate-700 leading-relaxed">{summary.quickSummary}</p>
          {bmi && (
            <div className="flex items-center gap-3 pt-1 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Peso</span>
                <span className="text-sm font-semibold text-slate-700">{id.weight} kg</span>
              </div>
              <span className="text-slate-300">·</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Altura</span>
                <span className="text-sm font-semibold text-slate-700">{id.height} cm</span>
              </div>
              <span className="text-slate-300">·</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">IMC</span>
                <span className={`text-sm font-bold ${bmi.textColor}`}>{bmi.value}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${bmi.chipColor}`}>
                  {bmi.label}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Classificação ASA */}
      <ASACard formData={formData} />

      {/* Quadro de Medicamentos em Uso */}
      <MedicationsTableCard
        entries={medEntries}
        enrichedMeds={drugState.enrichedMeds}
        suggestions={drugState.suggestions}
        rxnavPending={drugState.rxnavPending}
      />

      {/* Interações medicamentosas — base local + RxNav */}
      <DrugInteractionsCard state={drugState} />

      {/* Avaliação Anestésica */}
      <AnestheticCard formData={formData} />

      {/* Alertas Médicos */}
      <AlertCard title="Alertas Médicos" color="red" items={summary.medicalAlerts}
        icon={<svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
        </svg>} />

      {/* Alertas Odontológicos */}
      <AlertCard title="Alertas Odontológicos" color="amber" items={summary.dentalAlerts}
        icon={<svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path fillRule="evenodd" d="M9.661 2.237a.531.531 0 01.678 0 11.947 11.947 0 007.078 2.749.5.5 0 01.479.425c.069.52.104 1.05.104 1.589 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 01-.332 0C5.26 16.563 2 12.162 2 7c0-.538.035-1.069.104-1.589a.5.5 0 01.48-.425 11.947 11.947 0 007.077-2.749z" clipRule="evenodd" />
        </svg>} />

      {/* Pontos de Comunicação */}
      <AlertCard title="Pontos de Comunicação" color="blue" items={summary.communicationPoints}
        icon={<svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
        </svg>} />

      {/* Oportunidades Clínicas */}
      <AlertCard title="Oportunidades Clínicas a Investigar" color="teal" items={summary.clinicalOpportunities}
        icon={<svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
          <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
        </svg>} />

      {/* Perguntas Sugeridas */}
      <QuestionCard questions={summary.suggestedQuestions} />

      {/* Privacidade — consultas online (opt-in) */}
      <PrivacyCard />

      {/* Salvar ficha em arquivo local (.json) */}
      <ExportFichaCard formData={formData} />

      {/* Texto para Prontuário */}
      <NarrativeTextCard formData={formData} />

      {/* Editar Ficha */}
      <div className="rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 bg-slate-50 border-b border-slate-200">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-slate-500 flex-shrink-0">
            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
          </svg>
          <h3 className="text-sm font-semibold text-slate-700">Editar Ficha</h3>
          <span className="ml-auto text-xs text-slate-400">Clique para corrigir qualquer etapa</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-slate-100">
          {EDIT_STEPS.map((step, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onEditStep(i)}
              className="group flex flex-col gap-1 bg-white px-4 py-3.5 text-left hover:bg-blue-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 flex-shrink-0 transition-colors">
                  {step.icon}
                </svg>
                <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-700 transition-colors leading-tight">
                  {step.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug pl-5 line-clamp-1">
                {step.hint(formData)}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Rodapé */}
      <div className="bg-slate-100 rounded-xl p-4 text-xs text-slate-500 leading-relaxed">
        Este resumo foi gerado automaticamente com base nas respostas do questionário pré-consulta.
        Não constitui diagnóstico clínico. O diagnóstico deve ser realizado pelo profissional mediante
        exame clínico completo, exames complementares e anamnese presencial. As interações medicamentosas
        são verificadas via RxNav (NLM/NIH) e devem ser confirmadas com fonte clínica especializada.
      </div>

      {/* Ações */}
      <div className="flex flex-col gap-2 pt-2">
        {/* Linha de impressão */}
        <div className="flex gap-2">
          {/* Imprimir Anamnese */}
          <button
            type="button"
            onClick={() => printAnamneseOnly(formData)}
            className="flex-1 py-2.5 px-4 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
              <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a1 1 0 002 0v-2h6v2a1 1 0 002 0v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a1 1 0 00-1-1H6a1 1 0 00-1 1zm2 0h6v3H7V4zm-1 9v-1a1 1 0 011-1h6a1 1 0 011 1v1H6z" clipRule="evenodd" />
            </svg>
            <span>Imprimir / PDF da Anamnese</span>
          </button>

          {/* Imprimir / Salvar PDF do Resumo do Dentista */}
          <button
            type="button"
            onClick={() => printSummaryOnly(formData, {
              drugInteractions: drugState.interactions,
              enrichedMeds: drugState.enrichedMeds,
            })}
            className="flex-1 py-2.5 px-4 bg-blue-700 text-white rounded-xl text-sm font-medium hover:bg-blue-800 transition-colors flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
              <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a1 1 0 002 0v-2h6v2a1 1 0 002 0v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a1 1 0 00-1-1H6a1 1 0 00-1 1zm2 0h6v3H7V4zm-1 9v-1a1 1 0 011-1h6a1 1 0 011 1v1H6z" clipRule="evenodd" />
            </svg>
            <span>Imprimir / Salvar PDF</span>
          </button>
        </div>

        {/* Nova Ficha */}
        <button type="button" onClick={onReset}
          className="w-full py-2.5 px-4 bg-slate-100 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200 transition-colors">
          Nova Ficha
        </button>
      </div>
    </div>
  );
}
