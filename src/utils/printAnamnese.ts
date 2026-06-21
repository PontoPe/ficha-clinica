import { FormData } from '../types/form';
import { generateSummary } from './generateSummary';
import { getASAClass } from './asaClassification';
import { getMedicationEntries } from './medicationDatabase';
import { getProfileAlerts, evaluateAnesthetic, ANESTHETICS } from './anesthetics';
import { DrugInteraction } from '../services/rxnav';
import { EnrichedMedInfo } from '../hooks/useDrugInteractions';

export interface PrintExtras {
  drugInteractions?: DrugInteraction[];
  qrSvgString?: string;
  enrichedMeds?: Record<string, EnrichedMedInfo>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function esc(s: string | undefined | null): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function calcAge(birthDate: string): string {
  if (!birthDate) return '';
  const birth = new Date(birthDate + 'T12:00:00');
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return `${age} anos`;
}

function box(checked: boolean, label: string): string {
  return `<span class="cb-item${checked ? ' cb-on' : ''}">
    <span class="cb">${checked ? '&#x2611;' : '&#x2610;'}</span>${esc(label)}
  </span>`;
}

function yesNo(v: boolean | null, label: string): string {
  const yes = v === true;
  const no  = v === false;
  return `<span class="yn-row">
    <span class="yn-label">${esc(label)}</span>
    <span class="yn-opt${yes ? ' yn-on' : ''}">&#x2611; Sim</span>
    <span class="yn-opt${no  ? ' yn-on' : ''}">&#x2611; Não</span>
  </span>`;
}

function fieldRow(label: string, value: string): string {
  if (!value) return '';
  return `<div class="field-row"><span class="f-label">${esc(label)}:</span><span class="f-val">${esc(value)}</span></div>`;
}

function sectionTitle(n: string, title: string): string {
  return `<div class="sec-title"><span class="sec-n">${n}</span> ${esc(title)}</div>`;
}

function catTitle(title: string): string {
  return `<div class="cat-title">${esc(title)}</div>`;
}

function alertRow(severity: string, text: string): string {
  const cls = severity === 'high' ? 'al-hi' : severity === 'medium' ? 'al-md' : 'al-lo';
  const dot = severity === 'high' ? '●' : severity === 'medium' ? '◉' : '○';
  return `<div class="alert-row ${cls}"><span class="al-dot">${dot}</span><span>${esc(text)}</span></div>`;
}

// ── CSS ───────────────────────────────────────────────────────────────────────

const CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #111; background: #fff; }
  .page { max-width: 780px; margin: 0 auto; padding: 16mm 18mm; }
  .doc-header { text-align: center; border-bottom: 2px solid #1a3a6b; padding-bottom: 8pt; margin-bottom: 14pt; }
  .doc-header h1 { font-size: 13pt; color: #1a3a6b; letter-spacing: .5pt; }
  .doc-header h2 { font-size: 11pt; font-weight: normal; color: #444; margin-top: 3pt; }
  .doc-header .date-line { font-size: 9pt; color: #777; margin-top: 4pt; }

  .sec-title { display: flex; align-items: center; gap: 6pt; background: #1a3a6b; color: #fff;
    padding: 4pt 8pt; border-radius: 2pt; margin: 14pt 0 7pt; font-size: 10.5pt; font-weight: bold; }
  .sec-n { background: #fff; color: #1a3a6b; border-radius: 50%; width: 17pt; height: 17pt;
    display: flex; align-items: center; justify-content: center; font-size: 9pt; font-weight: bold; flex-shrink: 0; }
  .cat-title { font-size: 9pt; font-weight: bold; text-transform: uppercase; color: #555;
    border-bottom: 1pt dotted #bbb; margin: 9pt 0 5pt; letter-spacing: .4pt; }

  .field-row { display: flex; gap: 8pt; margin: 3pt 0; font-size: 10pt; }
  .f-label { font-weight: bold; color: #444; min-width: 120pt; flex-shrink: 0; }
  .f-val { color: #111; flex: 1; }

  .cb-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3pt 6pt; margin: 4pt 0 8pt; }
  .cb-item { display: flex; align-items: flex-start; gap: 4pt; font-size: 9.5pt; color: #333; line-height: 1.3; }
  .cb-item.cb-on { font-weight: bold; color: #111; }
  .cb { font-size: 11pt; flex-shrink: 0; line-height: 1; margin-top: 1pt; }

  .yn-grid { display: flex; flex-direction: column; gap: 4pt; margin: 6pt 0; }
  .yn-row { display: flex; align-items: baseline; gap: 8pt; font-size: 10pt; }
  .yn-label { flex: 1; color: #333; }
  .yn-opt { color: #888; font-size: 9.5pt; }
  .yn-opt.yn-on { color: #111; font-weight: bold; }

  .text-block { background: #f7f7f7; border: 1pt solid #ddd; border-radius: 2pt;
    padding: 6pt 8pt; margin: 4pt 0; font-size: 10pt; min-height: 22pt; white-space: pre-wrap; }
  .text-empty { color: #bbb; font-style: italic; }

  /* Signature */
  .sig-section { margin-top: 18pt; padding-top: 12pt; border-top: 1pt solid #bbb; }
  .sig-section h4 { font-size: 10pt; color: #444; margin-bottom: 12pt; }
  .sig-row { display: flex; gap: 30pt; margin-top: 28pt; }
  .sig-field { flex: 1; text-align: center; }
  .sig-line { border-bottom: 1pt solid #111; margin-bottom: 5pt; }
  .sig-lbl { font-size: 8.5pt; color: #555; }

  /* Summary section */
  .summary-header { text-align: center; border-bottom: 2px solid #1a3a6b; padding-bottom: 8pt; margin-bottom: 14pt; }
  .summary-header h1 { font-size: 13pt; color: #1a3a6b; }
  .quick-box { background: #f0f4ff; border: 1pt solid #b3c6e8; border-radius: 3pt;
    padding: 8pt 10pt; margin: 8pt 0; font-size: 10pt; line-height: 1.6; }

  .alert-row { display: flex; gap: 7pt; align-items: flex-start; padding: 4pt 8pt;
    border-radius: 2pt; margin: 3pt 0; font-size: 9.5pt; line-height: 1.4; }
  .al-hi  { background: #fff0f0; border-left: 3pt solid #c62828; }
  .al-md  { background: #fff8f0; border-left: 3pt solid #e65100; }
  .al-lo  { background: #fffde7; border-left: 3pt solid #f9a825; }
  .al-dot { flex-shrink: 0; margin-top: 1pt; font-size: 9pt; }
  .al-hi .al-dot  { color: #c62828; }
  .al-md .al-dot  { color: #e65100; }
  .al-lo .al-dot  { color: #f9a825; }

  .asa-badge { display: inline-flex; align-items: center; gap: 8pt;
    padding: 4pt 12pt; border-radius: 20pt; font-weight: bold; font-size: 11pt; margin: 6pt 0; }
  .asa-I   { background: #d1fae5; color: #065f46; border: 1pt solid #6ee7b7; }
  .asa-II  { background: #fef3c7; color: #78350f; border: 1pt solid #fcd34d; }
  .asa-III { background: #ffedd5; color: #7c2d12; border: 1pt solid #fb923c; }
  .asa-IV  { background: #fee2e2; color: #7f1d1d; border: 1pt solid #f87171; }

  /* Anesthetics table */
  .anesth-table { width: 100%; border-collapse: collapse; font-size: 9pt; margin: 6pt 0; }
  .anesth-table th { background: #e8edf5; padding: 4pt 6pt; border: 1pt solid #c0c8d8; font-size: 8.5pt; text-align: left; }
  .anesth-table td { padding: 4pt 6pt; border: 1pt solid #d4d9e3; vertical-align: top; }
  .anesth-table tr:nth-child(even) td { background: #f7f8fc; }
  .an-safe   { color: #065f46; font-weight: bold; }
  .an-caution{ color: #78350f; font-weight: bold; }
  .an-avoid  { color: #7f1d1d; font-weight: bold; }
  .an-dot-safe   { color: #10b981; }
  .an-dot-caution{ color: #f59e0b; }
  .an-dot-avoid  { color: #ef4444; }
  .chip-salt { background: #dbeafe; color: #1e40af; border-radius: 3pt; padding: 1pt 4pt; font-size: 8pt; }
  .chip-vc   { background: #ffedd5; color: #9a3412; border-radius: 3pt; padding: 1pt 4pt; font-size: 8pt; }
  .chip-sulf { background: #fee2e2; color: #991b1b; border-radius: 3pt; padding: 1pt 4pt; font-size: 8pt; }
  .chip-ok   { background: #d1fae5; color: #065f46; border-radius: 3pt; padding: 1pt 4pt; font-size: 8pt; }
  .an-alert-hi  { color: #c62828; font-size: 8.5pt; }
  .an-alert-md  { color: #e65100; font-size: 8.5pt; }
  .an-alert-lo  { color: #f9a825; font-size: 8.5pt; }

  table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin: 6pt 0; }
  th { background: #e8edf5; text-align: left; padding: 4pt 7pt; border: 1pt solid #c0c8d8; font-size: 9pt; }
  td { padding: 4pt 7pt; border: 1pt solid #d4d9e3; vertical-align: top; }
  tr:nth-child(even) td { background: #f7f8fc; }

  @media print {
    body { font-size: 10pt; }
    .page-break { page-break-before: always; break-before: page; }
    .page { padding: 12mm 14mm; }
    a { text-decoration: none; color: inherit; }
  }
`;

// ── Gerador HTML ──────────────────────────────────────────────────────────────

function openAndPrint(html: string): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) { alert('Permita pop-ups para imprimir.'); return; }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 400);
}

/** Imprime apenas a Ficha de Anamnese (Parte 1) */
export function printAnamneseOnly(formData: FormData): void {
  openAndPrint(buildAnamneseHTML(formData));
}

/** Imprime apenas o Resumo do Dentista (Parte 2) */
export function printSummaryOnly(formData: FormData, extras?: PrintExtras): void {
  openAndPrint(buildSummaryHTML(formData, extras));
}

/** Imprime os dois juntos (compatibilidade) */
export function printAnamnese(formData: FormData, extras?: PrintExtras): void {
  openAndPrint(buildPrintHTML(formData, extras));
}

// ── Wrapper HTML completo ──────────────────────────────────────────────────────

function wrapDoc(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>${CSS}</style>
</head>
<body>
  ${body}
</body>
</html>`;
}

// ── PARTE 1: Ficha de Anamnese ────────────────────────────────────────────────

function buildPart1Body(fd: FormData): string {
  const { identification: id, mainComplaint: mc, generalHealth: gh,
    medications: med, dentalHistory: dh, oralSymptoms: os,
    aesthetics: ae, carePreferences: cp } = fd;
  const today = new Date().toLocaleDateString('pt-BR');
  const age   = calcAge(id.birthDate);

  return /* html */`
  <div class="page">
    <div class="doc-header">
      <h1>FICHA DE ANAMNESE ODONTOLÓGICA</h1>
      <h2>${esc(id.fullName) || 'Paciente'}</h2>
      <div class="date-line">Data do preenchimento: ${today}</div>
    </div>

    ${sectionTitle('1', 'Identificação')}
    ${fieldRow('Nome completo', id.fullName)}
    ${fieldRow('Data de nascimento', id.birthDate ? `${new Date(id.birthDate + 'T12:00:00').toLocaleDateString('pt-BR')} (${age})` : '')}
    ${fieldRow('Profissão', id.profession)}
    ${fieldRow('Telefone / WhatsApp', id.phone)}
    ${fieldRow('E-mail', id.email)}
    ${id.preferredContact ? fieldRow('Canal de contato preferido', ({ whatsapp: 'WhatsApp', email: 'E-mail', phone: 'Telefone', sms: 'SMS' } as Record<string,string>)[id.preferredContact] ?? id.preferredContact) : ''}
    ${(id.weight || id.height) ? (() => {
      const parts: string[] = [];
      if (id.weight) parts.push(`${id.weight} kg`);
      if (id.height) parts.push(`${id.height} cm`);
      if (id.weight && id.height) {
        const hm = parseFloat(id.height) / 100;
        const bmi = Math.round(parseFloat(id.weight) / (hm * hm) * 10) / 10;
        if (!isNaN(bmi)) parts.push(`IMC ${bmi}`);
      }
      return fieldRow('Peso / Altura / IMC', parts.join('  ·  '));
    })() : ''}

    ${sectionTitle('2', 'Queixa Principal')}
    <div class="f-label" style="margin-bottom:4pt;">Motivo da consulta:</div>
    <div class="text-block${!mc.motivation ? ' text-empty' : ''}">${esc(mc.motivation) || 'Não informado'}</div>
    ${fieldRow('Duração', mc.duration)}
    <div class="yn-grid">
      ${yesNo(mc.hasPain, 'Sente dor?')}
      ${yesNo(mc.hasAestheticConcern, 'Preocupação estética?')}
      ${yesNo(mc.hasMasticationDifficulty, 'Dificuldade de mastigação?')}
    </div>
    ${mc.expectations ? `<div class="f-label" style="margin:6pt 0 3pt;">Expectativas:</div>
    <div class="text-block">${esc(mc.expectations)}</div>` : ''}

    ${sectionTitle('3', 'Saúde Geral')}

    ${catTitle('Cardiovascular')}
    <div class="cb-grid">
      ${box(gh.heartDisease, 'Doença cardíaca')}
      ${box(gh.congestiveHeart, 'Insuf. cardíaca congestiva')}
      ${box(gh.heartAttack, 'Infarto do miocárdio')}
      ${box(gh.anginaPectoris, 'Angina pectoris')}
      ${box(gh.hypertension, 'Hipertensão arterial')}
      ${box(gh.heartMurmur, 'Sopro cardíaco')}
      ${box(gh.mitralValveProlapse, 'Prolapso válvula mitral')}
      ${box(gh.rheumaticFever, 'Febre reumática')}
      ${box(gh.congenitalHeartDefect, 'Defeito cardíaco congênito')}
      ${box(gh.artificialHeartValve, 'Válvula cardíaca artificial')}
      ${box(gh.arrhythmia, 'Arritmia')}
      ${box(gh.pacemaker, 'Marca-passo')}
      ${box(gh.heartSurgery, 'Cirurgia cardíaca')}
      ${box(gh.stroke, 'AVC / Derrame cerebral')}
      ${box(gh.aneurysm, 'Aneurisma')}
    </div>

    ${catTitle('Hematológico')}
    <div class="cb-grid">
      ${box(gh.anemia, 'Anemia')}
      ${box(gh.hemophilia, 'Hemofilia')}
      ${box(gh.prolongedBleeding, 'Sangramento prolongado')}
      ${box(gh.leukemia, 'Leucemia')}
      ${box(gh.bloodTransfusion, 'Transfusão de sangue')}
    </div>

    ${catTitle('Neural e Sensorial')}
    <div class="cb-grid">
      ${box(gh.epilepsy, 'Epilepsia')}
      ${box(gh.fainting, 'Desmaios / Síncope')}
      ${box(gh.severeHeadaches, 'Cefaleia intensa / Enxaqueca')}
      ${box(gh.glaucoma, 'Glaucoma')}
      ${box(gh.psychiatricTreatment, 'Tratamento psiquiátrico')}
    </div>

    ${catTitle('Gastrointestinal')}
    <div class="cb-grid">
      ${box(gh.stomachUlcer, 'Úlcera péptica')}
      ${box(gh.gastritis, 'Gastrite')}
      ${box(gh.reflux, 'Refluxo gastroesofágico (DRGE)')}
      ${box(gh.hepatitis, 'Hepatite')}
      ${box(gh.liverDisease, 'Doenças do fígado')}
      ${box(gh.cirrhosis, 'Cirrose')}
    </div>

    ${catTitle('Respiratório')}
    <div class="cb-grid">
      ${box(gh.allergicRhinitis, 'Rinite alérgica')}
      ${box(gh.asthma, 'Asma')}
      ${box(gh.tuberculosis, 'Tuberculose')}
      ${box(gh.breathingDifficulty, 'Dificuldade respiratória')}
      ${box(gh.chronicCough, 'Tosse crônica')}
      ${box(gh.oralBreather, 'Respirador oral (respira pela boca)')}
    </div>

    ${catTitle('Endócrino / Metabólico')}
    <div class="cb-grid">
      ${box(gh.diabetes, 'Diabetes mellitus')}
      ${box(gh.thyroidProblem, 'Problema de tireoide')}
      ${box(gh.osteoporosis, 'Osteoporose')}
    </div>

    ${catTitle('Outras Condições')}
    <div class="cb-grid">
      ${box(gh.hivPositive, 'HIV positivo')}
      ${box(gh.std, 'DST / Infecção sexualmente transmissível')}
      ${box(gh.kidneyProblem, 'Problema renal')}
      ${box(gh.latexAllergy, 'Alergia a látex')}
      ${box(gh.jointProblems, 'Problemas articulares')}
      ${box(gh.artificialJoints, 'Articulação artificial')}
      ${box(gh.herpes, 'Herpes')}
      ${box(gh.tumorOrCancer, 'Tumor ou câncer')}
      ${box(gh.oncologicalTreatment, 'Tratamento oncológico ativo')}
      ${box(gh.radiotherapy, 'Radioterapia')}
      ${box(gh.chemotherapy, 'Quimioterapia')}
      ${box(gh.smoker, 'Tabagismo')}
      ${box(gh.alcoholUse, 'Uso de álcool')}
      ${box(gh.drugDependency, 'Dependência química')}
    </div>

    ${catTitle('Perguntas Específicas')}
    <div class="yn-grid">
      ${yesNo(gh.underMedicalCare, 'Está sob cuidados médicos atualmente?')}
      ${yesNo(gh.cortisoneLast12Months, 'Tomou cortisona/esteroide nos últimos 12 meses?')}
      ${yesNo(gh.reactionToAnesthesia, 'Já teve reação a anestesia odontológica ou geral?')}
      ${yesNo(gh.priorSurgery, 'Já fez alguma cirurgia ou operação?')}
      ${yesNo(gh.everHospitalized, 'Já esteve hospitalizado?')}
      ${yesNo(gh.chestPainOnExertion, 'Ao subir escadas ou caminhar, precisa parar por dor no peito ou cansaço?')}
      ${yesNo(gh.ankleSwelling, 'Seus tornozelos incham?')}
      ${yesNo(gh.sleepWithMultiplePillows, 'Precisa de múltiplos travesseiros para dormir?')}
      ${yesNo(gh.intentionalWeightLoss, 'Perdeu peso intencionalmente nos últimos meses?')}
      ${yesNo(gh.pregnant, 'Está grávida?')}
    </div>
    ${gh.anesthesiaDetails ? `<div style="margin-top:4pt;">${fieldRow('Detalhes da reação a anestesia', gh.anesthesiaDetails)}</div>` : ''}
    ${gh.surgeryDetails ? `<div style="margin-top:2pt;">${fieldRow('Detalhes de cirurgia', gh.surgeryDetails)}</div>` : ''}
    ${gh.lastHospitalizationDate ? `<div style="margin-top:2pt;">${fieldRow('Data da hospitalização', gh.lastHospitalizationDate)}</div>` : ''}
    ${gh.observations ? `<div class="f-label" style="margin:6pt 0 3pt;">Observações:</div>
    <div class="text-block">${esc(gh.observations)}</div>` : ''}

    ${sectionTitle('4', 'Medicamentos e Alergias')}
    <div class="yn-grid" style="margin-bottom:6pt;">
      ${yesNo(med.takesMedications, 'Usa algum medicamento atualmente?')}
    </div>
    ${med.takesMedications ? `<div class="f-label" style="margin-bottom:3pt;">Medicamentos em uso:</div>
    <div class="text-block${!med.medicationsList ? ' text-empty' : ''}">${esc(med.medicationsList) || 'Não listado'}</div>` : ''}
    <div class="yn-grid" style="margin-top:8pt;margin-bottom:6pt;">
      ${yesNo(med.hasAllergies, 'Possui alguma alergia conhecida?')}
    </div>
    ${med.hasAllergies ? `<div class="f-label" style="margin-bottom:3pt;">Alergias:</div>
    <div class="text-block${!med.allergiesList ? ' text-empty' : ''}">${esc(med.allergiesList) || 'Não listado'}</div>` : ''}

    ${sectionTitle('5', 'Histórico Odontológico')}
    ${fieldRow('Última consulta odontológica', dh.lastVisit)}
    <div class="cb-grid" style="margin-top:6pt;">
      ${box(dh.hasImplants === true, 'Implantes osseointegrados')}
      ${box(dh.hasCrownsOrVeneers === true, 'Coroas ou facetas')}
      ${box(dh.hasPeriodontalTreatment === true, 'Tratamento periodontal')}
      ${box(dh.hasOrthodontics === true, 'Ortodontia')}
      ${box(dh.hadBadExperience === true, 'Experiência negativa prévia')}
    </div>
    ${dh.badExperienceDescription ? `<div class="f-label" style="margin:4pt 0 2pt;">Descrição da experiência negativa:</div>
    <div class="text-block">${esc(dh.badExperienceDescription)}</div>` : ''}

    ${sectionTitle('6', 'Sintomas Bucais Atuais')}
    <div class="cb-grid">
      ${box(os.gumBleeding, 'Sangramento gengival')}
      ${box(os.sensitivity, 'Sensibilidade dentária')}
      ${box(os.painWhenChewing, 'Dor ao mastigar')}
      ${box(os.breakingTeeth, 'Dentes quebrando')}
      ${box(os.bruxism, 'Bruxismo / Apertamento')}
      ${box(os.tmjPain, 'Dor na ATM')}
      ${box(os.badBreath, 'Mau hálito (halitose)')}
      ${box(os.toothMobility, 'Mobilidade dentária')}
      ${box(os.missingTeeth, 'Dentes ausentes')}
    </div>

    ${sectionTitle('7', 'Estética e Expectativas')}
    <div class="yn-grid" style="margin-bottom:6pt;">
      ${yesNo(ae.satisfiedWithSmile, 'Está satisfeito(a) com o seu sorriso?')}
    </div>
    ${ae.wantsToImprove?.length ? fieldRow('Deseja melhorar', ae.wantsToImprove.join(', ')) : ''}
    ${ae.mainConcern ? `<div class="f-label" style="margin:4pt 0 2pt;">Principal preocupação:</div>
    <div class="text-block">${esc(ae.mainConcern)}</div>` : ''}
    ${ae.priorityLevel ? fieldRow('Prioridade estética', { high: 'Alta', medium: 'Média', low: 'Baixa' }[ae.priorityLevel] ?? '') : ''}

    ${sectionTitle('8', 'Preferências de Atendimento')}
    ${cp.prefersDetailedExplanations ? fieldRow('Comunicação', cp.prefersDetailedExplanations === 'detailed' ? 'Prefere explicações detalhadas' : 'Prefere comunicação objetiva') : ''}
    <div class="yn-grid" style="margin:4pt 0;">
      ${yesNo(cp.fearsTreatment, 'Tem ansiedade ou medo relacionado ao tratamento?')}
    </div>
    ${cp.mainConcerns?.length ? fieldRow('Preocupações principais', cp.mainConcerns.join(', ')) : ''}
    ${cp.prefersTreatmentPlan ? fieldRow('Preferência de plano', cp.prefersTreatmentPlan === 'complete' ? 'Plano completo de uma vez' : 'Tratamento em etapas') : ''}

    ${sectionTitle('9', 'Consentimento e Assinatura')}
    <p style="font-size:9.5pt; color:#444; line-height:1.5; margin-bottom:8pt;">
      Declaro que as informações prestadas nesta ficha são verdadeiras e completas.
      Autorizo a realização de procedimentos odontológicos necessários ao meu tratamento,
      após esclarecimento dos riscos e benefícios pelo profissional responsável.
    </p>
    <div class="sig-section">
      <div class="sig-row">
        <div class="sig-field">
          <div class="sig-line"></div>
          <div class="sig-lbl">Assinatura do Paciente</div>
        </div>
        <div class="sig-field">
          <div class="sig-line"></div>
          <div class="sig-lbl">Data: _____ / _____ / _________</div>
        </div>
        <div class="sig-field">
          <div class="sig-line"></div>
          <div class="sig-lbl">Responsável legal (se aplicável)</div>
        </div>
      </div>
    </div>
  </div>`;
}

// ── PARTE 2: Resumo Clínico do Dentista ───────────────────────────────────────

function buildPart2Body(fd: FormData, extras?: PrintExtras, pageBreak = false): string {
  const { identification: id } = fd;
  const today  = new Date().toLocaleDateString('pt-BR');
  const age    = calcAge(id.birthDate);
  const summary = generateSummary(fd);
  const asa    = getASAClass(fd);
  const meds   = fd.medications.takesMedications && fd.medications.medicationsList
    ? getMedicationEntries(fd.medications.medicationsList)
    : [];
  const anesthProfileAlerts = getProfileAlerts(fd);
  const drugInteractions = extras?.drugInteractions ?? [];
  const qrSvgString = extras?.qrSvgString ?? '';
  const enrichedMeds = extras?.enrichedMeds ?? {};

  const anesthEvaluations = ANESTHETICS.map(a => evaluateAnesthetic(a.id, fd)).filter(Boolean) as NonNullable<ReturnType<typeof evaluateAnesthetic>>[];
  const statusLabel = { safe: 'Recomendado', caution: 'Com precauções', avoid: 'Evitar' };
  const statusCls   = { safe: 'an-safe', caution: 'an-caution', avoid: 'an-avoid' };
  const statusDot   = { safe: '●', caution: '◉', avoid: '✕' };
  const statusDotCls= { safe: 'an-dot-safe', caution: 'an-dot-caution', avoid: 'an-dot-avoid' };

  return /* html */`
  <div class="page${pageBreak ? ' page-break' : ''}">
    <div class="summary-header">
      <h1>RESUMO CLÍNICO — USO EXCLUSIVO DO DENTISTA</h1>
      <div style="font-size:9pt;color:#777;margin-top:4pt;">
        Paciente: <strong>${esc(id.fullName) || '—'}</strong>${age ? ` · ${age}` : ''}${id.profession ? ` · ${esc(id.profession)}` : ''}
        &nbsp;·&nbsp; Data: ${today}
        ${id.phone ? `&nbsp;·&nbsp; ${esc(id.phone)}` : ''}
        ${id.email ? `&nbsp;·&nbsp; ${esc(id.email)}` : ''}
      </div>
    </div>

    ${sectionTitle('', 'Visão Clínica Rápida')}
    <div class="quick-box">${esc(summary.quickSummary)}</div>

    ${sectionTitle('', 'Classificação ASA')}
    <div class="asa-badge asa-${asa.class}">ASA ${asa.class} — ${esc(asa.description)}</div>
    ${asa.reasons.length ? `<ul style="font-size:9.5pt;margin:4pt 0 0 16pt;color:#444;line-height:1.7;">
      ${asa.reasons.map(r => `<li>${esc(r)}</li>`).join('')}
    </ul>` : ''}

    ${summary.medicalAlerts.length ? `
    ${sectionTitle('', `Alertas Médicos (${summary.medicalAlerts.length})`)}
    ${summary.medicalAlerts.map(a => alertRow(a.severity, a.text)).join('')}` : ''}

    ${summary.dentalAlerts.length ? `
    ${sectionTitle('', `Alertas Odontológicos (${summary.dentalAlerts.length})`)}
    ${summary.dentalAlerts.map(a => alertRow(a.severity, a.text)).join('')}` : ''}

    ${summary.clinicalOpportunities.length ? `
    ${sectionTitle('', `Oportunidades Clínicas a Investigar (${summary.clinicalOpportunities.length})`)}
    ${summary.clinicalOpportunities.map(a => alertRow(a.severity, a.text)).join('')}` : ''}

    ${meds.length ? `
    ${sectionTitle('', 'Medicamentos em Uso')}
    <table>
      <thead>
        <tr><th>Medicamento</th><th>Classe Terapêutica</th><th>Cuidado Odontológico</th></tr>
      </thead>
      <tbody>
        ${meds.map(m => {
          const local = m.info;
          const enriched = enrichedMeds[m.original];
          const fn   = local?.fn   ?? enriched?.fn   ?? '—';
          const care = local?.care ?? enriched?.care ?? 'Verificar manualmente';
          const tag  = !local && enriched ? ' <span style="font-size:7.5pt;color:#6366f1;font-weight:600;">[RxNorm]</span>' : '';
          return `<tr>
          <td><strong>${esc(m.original)}</strong>${tag}</td>
          <td>${esc(fn)}</td>
          <td>${esc(care)}</td>
        </tr>`;
        }).join('')}
      </tbody>
    </table>` : ''}

    ${drugInteractions.length ? `
    ${sectionTitle('', `Interações Medicamentosas (${drugInteractions.length})`)}
    <table>
      <thead>
        <tr><th>Medicamento A</th><th>Medicamento B</th><th>Gravidade</th><th>Descrição</th></tr>
      </thead>
      <tbody>
        ${drugInteractions.map(i => {
          const sev = i.severity === 'high' ? 'Alta' : i.severity === 'moderate' ? 'Moderada' : 'Baixa';
          const cls = i.severity === 'high' ? 'color:#c62828' : i.severity === 'moderate' ? 'color:#e65100' : 'color:#f9a825';
          return `<tr>
            <td>${esc(i.drug1)}</td>
            <td>${esc(i.drug2)}</td>
            <td style="${cls};font-weight:bold;">${sev}</td>
            <td>${esc(i.description)}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>` : ''}

    ${sectionTitle('', 'Anestésicos — Avaliação para este Paciente')}
    ${anesthProfileAlerts.length ? `
    <div style="margin-bottom:8pt;">
      ${anesthProfileAlerts.map(a => alertRow(a.severity, a.text)).join('')}
    </div>` : ''}
    <table class="anesth-table">
      <thead>
        <tr>
          <th>Anestésico</th>
          <th>Composição</th>
          <th>Status</th>
          <th>Observações clínicas</th>
        </tr>
      </thead>
      <tbody>
        ${anesthEvaluations.map(ev => {
          const a = ev.anesthetic;
          const preservChip = a.preservative === 'metabisulfite'
            ? `<span class="chip-sulf">${esc(a.preservativeName)}</span>`
            : `<span class="chip-ok">Sem sulfito</span>`;
          const alertsHtml = ev.alerts.length
            ? ev.alerts.map(al => {
                const cls = al.severity === 'high' ? 'an-alert-hi' : al.severity === 'moderate' ? 'an-alert-md' : 'an-alert-lo';
                const dot = al.severity === 'high' ? '▲' : al.severity === 'moderate' ? '◆' : '◇';
                return `<div class="${cls}" style="margin-top:3pt;">${dot} ${esc(al.text)}</div>`;
              }).join('')
            : `<span style="color:#6b7280;font-size:8.5pt;">Sem restrições identificadas.</span>`;
          return `<tr>
            <td><strong>${esc(a.name)}</strong><br><span style="font-size:8pt;color:#6b7280;">${esc(a.brands)}</span></td>
            <td>
              <span class="chip-salt">${esc(a.saltName)}</span><br>
              <span class="chip-vc" style="margin-top:2pt;display:inline-block;">${esc(a.vcName)}</span><br>
              <span style="display:inline-block;margin-top:2pt;">${preservChip}</span>
            </td>
            <td class="${statusCls[ev.status]}">
              <span class="${statusDotCls[ev.status]}">${statusDot[ev.status]}</span> ${statusLabel[ev.status]}
            </td>
            <td>${alertsHtml}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    ${summary.communicationPoints.length ? `
    ${sectionTitle('', 'Comunicação e Abordagem')}
    ${summary.communicationPoints.map(a => alertRow(a.severity, a.text)).join('')}` : ''}

    ${summary.suggestedQuestions.length ? `
    ${sectionTitle('', 'Perguntas Sugeridas na Consulta')}
    <ul style="font-size:9.5pt;margin:4pt 0 0 16pt;color:#333;line-height:1.8;">
      ${summary.suggestedQuestions.map(q => `<li>${esc(q)}</li>`).join('')}
    </ul>` : ''}

    ${qrSvgString ? `
    ${sectionTitle('', 'QR Code — Reutilizar esta Ficha')}
    <div style="display:flex;align-items:flex-start;gap:16pt;margin-top:6pt;">
      <div style="border:1pt solid #ccc;border-radius:4pt;padding:6pt;background:#fff;flex-shrink:0;">
        ${qrSvgString}
      </div>
      <p style="font-size:9pt;color:#555;line-height:1.6;margin-top:4pt;">
        Escaneie este QR code para reabrir a ficha pré-preenchida em outro dispositivo.<br>
        Campos alterados serão destacados em amarelo para revisão.
      </p>
    </div>` : ''}

    <div style="margin-top:20pt;padding-top:10pt;border-top:1pt dotted #bbb;font-size:8.5pt;color:#888;line-height:1.5;">
      Resumo gerado automaticamente pela Ficha Clínica Inteligente com base nas respostas do questionário pré-consulta.
      Não substitui o diagnóstico clínico presencial. Interações medicamentosas verificadas via RxNav (NLM/NIH).
      <br>Gerado em: ${new Date().toLocaleString('pt-BR')}
    </div>
  </div>`;
}

// ── HTML por modalidade ────────────────────────────────────────────────────────

export function buildAnamneseHTML(fd: FormData): string {
  return wrapDoc(`Ficha de Anamnese — ${esc(fd.identification.fullName) || 'Paciente'}`, buildPart1Body(fd));
}

export function buildSummaryHTML(fd: FormData, extras?: PrintExtras): string {
  return wrapDoc(`Resumo Clínico — ${esc(fd.identification.fullName) || 'Paciente'}`, buildPart2Body(fd, extras, false));
}

function buildPrintHTML(fd: FormData, extras?: PrintExtras): string {
  const name = esc(fd.identification.fullName) || 'Paciente';
  return wrapDoc(`Ficha Clínica — ${name}`, buildPart1Body(fd) + buildPart2Body(fd, extras, true));
}
