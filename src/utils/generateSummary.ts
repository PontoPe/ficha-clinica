import { FormData } from '../types/form';

export type Severity = 'high' | 'medium' | 'low' | 'info';

export interface SummaryItem {
  text: string;
  severity: Severity;
}

export interface Summary {
  quickSummary: string;
  medicalAlerts: SummaryItem[];
  dentalAlerts: SummaryItem[];
  communicationPoints: SummaryItem[];
  clinicalOpportunities: SummaryItem[];
  suggestedQuestions: string[];
}

function calcAge(birthDate: string): number | null {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

const DURATION_LABELS: Record<string, string> = {
  'menos-1-semana': 'menos de 1 semana',
  '1-4-semanas': '1 a 4 semanas',
  '1-3-meses': '1 a 3 meses',
  '3-6-meses': '3 a 6 meses',
  'mais-6-meses': 'mais de 6 meses',
  'nao-preciso': 'tempo indeterminado',
};

export function generateSummary(data: FormData): Summary {
  const { identification, mainComplaint, generalHealth: gh, medications, dentalHistory, oralSymptoms, aesthetics, carePreferences } = data;

  const medicalAlerts: SummaryItem[] = [];
  const dentalAlerts: SummaryItem[] = [];
  const communicationPoints: SummaryItem[] = [];
  const clinicalOpportunities: SummaryItem[] = [];
  const suggestedQuestions: string[] = [];

  const age = calcAge(identification.birthDate);

  // ═══════════════════════════════════════════════════════════════════
  // ALERTAS MÉDICOS — baseados nas condições do Histórico Médico
  // Fonte: ADA, AHA, AAOS, CFO, diretrizes brasileiras
  // ═══════════════════════════════════════════════════════════════════

  // ── Cardiovascular ───────────────────────────────────────────────
  if (gh.pacemaker) {
    medicalAlerts.push({ severity: 'high', text: '⚡ Marca-passo / Desfibrilador — PROIBIDO uso de bisturi elétrico, ultrassom piezoelétrico e qualquer equipamento com campo eletromagnético. Comunicar médico antes de qualquer procedimento.' });
  }
  if (gh.artificialHeartValve) {
    medicalAlerts.push({ severity: 'high', text: 'Válvula cardíaca artificial — profilaxia antibiótica obrigatória conforme protocolo AHA antes de procedimentos invasivos (amoxicilina 2g VO 1h antes ou clindamicina se alérgico).' });
  }
  if (gh.heartAttack) {
    medicalAlerts.push({ severity: 'high', text: 'Infarto prévio — se < 6 meses: somente urgências com monitoração. Comunicar cardiologista antes de procedimentos eletivos. Provável anticoagulante em uso.' });
  }
  if (gh.congenitalHeartDefect) {
    medicalAlerts.push({ severity: 'high', text: 'Defeito congênito do coração — avaliar necessidade de profilaxia antibiótica; comunicar cardiologista; protocolo adaptado conforme tipo da lesão.' });
  }
  if (gh.aneurysm) {
    medicalAlerts.push({ severity: 'high', text: 'Aneurisma — risco de ruptura; evitar picos de PA e excesso de adrenalina; sessões curtas com controle do estresse.' });
  }
  if (gh.heartSurgery) {
    medicalAlerts.push({ severity: 'high', text: 'Cirurgia / Transplante cardíaco — verificar protocolo de imunossupressão e anticoagulação; comunicar cardiologista.' });
  }
  if (gh.hypertension) {
    medicalAlerts.push({ severity: 'high', text: 'Hipertensão — verificar PA antes de procedimentos (adiar se ≥160/100 mmHg). Limitar a adrenalina a 2 tubetes. Atenção a interações com vasoconstritores.' });
  }
  if (gh.heartDisease || gh.anginaPectoris) {
    medicalAlerts.push({ severity: 'high', text: `${gh.anginaPectoris ? 'Angina pectoris' : 'Doença cardíaca'} — sessões curtas (< 45 min); controle rigoroso da dor e do estresse; avaliar protocolo anestésico com cardiologista.` });
  }
  if (gh.arrhythmia) {
    medicalAlerts.push({ severity: 'medium', text: 'Arritmia — limitar vasoconstritores; monitorar durante procedimentos; ter desfibrilador acessível no consultório.' });
  }
  if (gh.heartMurmur) {
    medicalAlerts.push({ severity: 'medium', text: 'Sopro cardíaco — investigar se é funcional ou patológico; sopros patológicos podem exigir profilaxia antibiótica (verificar com cardiologista).' });
  }
  if (gh.mitralValveProlapse) {
    medicalAlerts.push({ severity: 'medium', text: 'Prolapso da válvula mitral — verificar se há regurgitação associada; com regurgitação: avaliar profilaxia antibiótica antes de procedimentos invasivos.' });
  }
  if (gh.rheumaticFever) {
    medicalAlerts.push({ severity: 'medium', text: 'Febre reumática prévia — investigar cardiopatia reumática residual; avaliar profilaxia antibiótica conforme protocolo AHA.' });
  }
  if (gh.stroke) {
    medicalAlerts.push({ severity: 'medium', text: 'AVC prévio — risco cardiovascular aumentado; checar anticoagulantes e antiplaquetários; sessões curtas; controle do estresse.' });
  }
  if (gh.congestiveHeart) {
    medicalAlerts.push({ severity: 'medium', text: 'Insuficiência cardíaca congestiva — posição semi-sentada (não decúbito total); sessões curtas; monitorar tolerância ao esforço.' });
  }

  // ── Sinal clínico combinado: possível ICC não diagnosticada ──────
  const iccSignals = [gh.ankleSwelling, gh.sleepWithMultiplePillows, gh.chestPainOnExertion].filter(Boolean).length;
  if (iccSignals >= 2 && !gh.congestiveHeart && !gh.heartDisease) {
    medicalAlerts.push({ severity: 'high', text: '⚠ Possível Insuficiência Cardíaca não diagnosticada — paciente relatou ≥2 sinais (edema de tornozelo, ortopneia, dispneia de esforço). Encaminhar para avaliação cardiológica antes de procedimentos eletivos.' });
  }

  // ── Hematológico ─────────────────────────────────────────────────
  if (gh.hemophilia) {
    medicalAlerts.push({ severity: 'high', text: 'Hemofilia — RISCO HEMORRÁGICO CRÍTICO. Qualquer procedimento cirúrgico exige consulta prévia com hematologista, reposição de fator de coagulação e protocolo hemostático específico.' });
  }
  if (gh.prolongedBleeding) {
    medicalAlerts.push({ severity: 'high', text: 'Tendência de sangramento prolongado — solicitar hemograma, TP/INR e TTPA antes de cirurgias. Protocolo hemostático obrigatório.' });
  }
  if (gh.leukemia) {
    medicalAlerts.push({ severity: 'high', text: 'Leucemia — verificar fase e tratamento; imunossupressão grave; risco de sangramento (trombocitopenia) e infecção. Comunicar oncologista.' });
  }
  if (gh.anemia) {
    medicalAlerts.push({ severity: 'medium', text: 'Anemia — pode comprometer cicatrização e tolerância a procedimentos longos; avaliar tipo e controle da anemia.' });
  }
  if (gh.bloodTransfusion) {
    medicalAlerts.push({ severity: 'low', text: 'Transfusão sanguínea prévia — investigar causa (pode indicar anemia, cirurgia de grande porte ou distúrbio de coagulação).' });
  }

  // ── Neural e Sensorial ───────────────────────────────────────────
  if (gh.epilepsy) {
    medicalAlerts.push({ severity: 'high', text: 'Epilepsia — ter plano de emergência para convulsão pronto; evitar gatilhos (luz estroboscópica, estresse excessivo); cuidado com metronidazol (pode diminuir limiar convulsivo).' });
  }
  if (gh.psychiatricTreatment) {
    medicalAlerts.push({ severity: 'medium', text: 'Tratamento psiquiátrico — verificar medicamentos: IMAO + vasoconstritores = CONTRAINDICADO; antipsicóticos podem prolongar QT; benzodiazepínicos potencializam sedativos.' });
  }
  if (gh.fainting) {
    medicalAlerts.push({ severity: 'medium', text: 'Histórico de desmaio — posição semi-reclinada durante atendimento; medidas anti-síncope (hidratação prévia, sesão curta, evitar jejum prolongado).' });
  }

  // ── Gastrointestinal ─────────────────────────────────────────────
  if (gh.hepatitis || gh.liverDisease || gh.cirrhosis) {
    const cond = gh.cirrhosis ? 'Cirrose' : gh.hepatitis ? 'Hepatite' : 'Doença hepática';
    medicalAlerts.push({ severity: 'high', text: `${cond} — REFORÇAR BIOSSEGURANÇA (hepatite B/C: risco de transmissão); metabolismo de fármacos hepáticos comprometido; possível coagulopatia. Checar TP antes de cirurgias.` });
  }
  if (gh.stomachUlcer || gh.gastritis) {
    medicalAlerts.push({ severity: 'medium', text: 'Úlcera / Gastrite — EVITAR AINEs (ibuprofeno, diclofenaco, nimesulida): risco de hemorragia digestiva. Preferir paracetamol ou dipirona para analgesia pós-operatória.' });
  }
  if (gh.reflux) {
    medicalAlerts.push({ severity: 'medium', text: 'Refluxo gastroesofágico (DRGE) — EVITAR AINEs; atenção a náuseas durante procedimentos em decúbito. Considerar posicionar o paciente com cabeça levemente elevada.' });
    dentalAlerts.push({ severity: 'medium', text: 'Refluxo gastroesofágico (DRGE) — possível causa de lesões não cariosas por erosão ácida (superfícies palatinas dos anteriores superiores e oclusais dos posteriores) e hipersensibilidade dentinária. Investigar padrão de desgaste e correlacionar com sintomas digestivos.' });
  }

  // ── Respiratório ─────────────────────────────────────────────────
  if (gh.tuberculosis) {
    medicalAlerts.push({ severity: 'high', text: 'Tuberculose — se doença ATIVA: somente urgências, EPI reforçado (máscara N95), sala com ventilação adequada, notificação compulsória. Se curada: informar no prontuário.' });
  }
  if (gh.asthma) {
    medicalAlerts.push({ severity: 'high', text: 'Asma — EVITAR AAS e AINEs (risco de broncoespasmo em asmáticos sensíveis). Atenção ao sulfito presente em anestésicos com vasoconstritor. Ter broncodilatador (salbutamol) disponível.' });
  }
  if (gh.oralBreather) {
    medicalAlerts.push({ severity: 'medium', text: 'Respirador oral — possível obstrução das vias aéreas superiores (desvio de septo, hipertrofia de adenoides, rinite). Considerar encaminhamento para otorrinolaringologia se não investigado.' });
    dentalAlerts.push({ severity: 'medium', text: 'Respirador oral — risco aumentado de: gengivite anterior, boca seca (xerostomia), maior índice de cárie cervical e erosão, alterações de crescimento facial e oclusão (mordida aberta, palato ogival). Investigar hábito e tempo de duração.' });
  }

  // ── Látex ────────────────────────────────────────────────────────
  if (gh.latexAllergy) {
    medicalAlerts.push({ severity: 'high', text: '🧤 Alergia ao látex — REMOVER todos os materiais com látex do ambiente: luvas, dique de borracha, elásticos. Usar APENAS materiais latex-free. Risco de reação anafilática.' });
  }

  // ── Articulações artificiais ─────────────────────────────────────
  if (gh.artificialJoints) {
    medicalAlerts.push({ severity: 'medium', text: 'Articulações artificiais — avaliar profilaxia antibiótica caso a caso (diretrizes ADA/AAOS 2015: não recomendada de rotina; considerar em imunossuprimidos, DM descontrolado, primeiros 2 anos pós-implante).' });
  }

  // ── Endócrinas ───────────────────────────────────────────────────
  if (gh.diabetes) {
    medicalAlerts.push({ severity: 'high', text: 'Diabetes — verificar controle (HbA1c idealmente < 7%); risco de hipoglicemia durante procedimento (agendar pela manhã, após refeição); cicatrização comprometida; risco aumentado de infecção.' });
  }
  if (gh.thyroidProblem) {
    medicalAlerts.push({ severity: 'medium', text: 'Problema de tireoide — HIRERtireoidismo: hipersensibilidade à epinefrina, risco de crise tireotóxica; hipotireoidismo: metabolismo de fármacos reduzido, maior sedação.' });
  }

  // ── DST / HIV ────────────────────────────────────────────────────
  if (gh.hivPositive) {
    medicalAlerts.push({ severity: 'high', text: 'HIV positivo — reforçar biossegurança padrão; avaliar contagem de CD4 e carga viral; risco de infecções oportunistas bucais (candidíase, leucoplasia pilosa); checar medicamentos antirretrovirais.' });
  }
  if (gh.std) {
    medicalAlerts.push({ severity: 'medium', text: 'DST ativa relatada — reforçar biossegurança; possível lesão oral associada (sífilis, gonorreia, herpes genital); checar cavidade oral atentamente.' });
  }

  // ── Oncológico ───────────────────────────────────────────────────
  if (gh.radiotherapy) {
    medicalAlerts.push({ severity: 'high', text: '☢ Radioterapia em cabeça/pescoço — RISCO DE OSTEORADIONECROSE. Extrações e cirurgias CONTRAINDICADAS sem autorização prévia do oncologista. Cicatrização gravemente comprometida. Se necessário, protocolo específico de HBO.' });
  }
  if (gh.chemotherapy) {
    medicalAlerts.push({ severity: 'high', text: 'Quimioterapia — imunossupressão e neutropenia: risco elevado de infecção; mucosite; trombocitopenia (risco hemorrágico). Idealmente, adiar procedimentos eletivos durante ciclos ativos.' });
  }
  if (gh.oncologicalTreatment && !gh.radiotherapy && !gh.chemotherapy) {
    medicalAlerts.push({ severity: 'high', text: 'Tratamento oncológico — identificar tipo, fase e modalidade; comunicar oncologista antes de procedimentos; protocolo odontológico oncológico indicado.' });
  }
  if (gh.tumorOrCancer && !gh.oncologicalTreatment) {
    medicalAlerts.push({ severity: 'medium', text: 'Tumor / Câncer — verificar localização, estágio e se há tratamento ativo; investigar lesões suspeitas na cavidade oral.' });
  }

  // ── Osteoporose ──────────────────────────────────────────────────
  if (gh.osteoporosis) {
    medicalAlerts.push({ severity: 'high', text: 'Osteoporose — INVESTIGAR USO DE BISFOSFONATOS (alendronato, zolendronato, Fosamax): risco de Osteonecrose dos Maxilares Associada a Medicamentos (MRONJ) em extrações e implantes.' });
  }

  // ── Cortisona ────────────────────────────────────────────────────
  if (gh.cortisoneLast12Months) {
    medicalAlerts.push({ severity: 'medium', text: 'Corticoterapia recente (≤12 meses) — possível insuficiência adrenal relativa; em procedimentos cirúrgicos estressantes, considerar suplementação de corticoide (protocolo de Dunlop).' });
  }

  // ── Anestesia ────────────────────────────────────────────────────
  if (gh.reactionToAnesthesia) {
    medicalAlerts.push({ severity: 'high', text: `Reação prévia a anestesia${gh.anesthesiaDetails ? ` ("${gh.anesthesiaDetails}")` : ''} — investigar anestésico envolvido (éster x amida); considerar teste antes; ter adrenalina e anti-histamínico disponíveis.` });
  }

  // ── Dor ao esforço (possível angina) ────────────────────────────
  if (gh.chestPainOnExertion && !gh.heartDisease && !gh.anginaPectoris) {
    medicalAlerts.push({ severity: 'high', text: 'Dor no peito aos esforços — possível angina ou IC não diagnosticada; ENCAMINHAR para avaliação cardiológica antes de procedimentos eletivos.' });
  }

  // ── Herpes ───────────────────────────────────────────────────────
  if (gh.herpes) {
    medicalAlerts.push({ severity: 'medium', text: 'Herpes — ADIAR procedimentos durante crises ativas (risco de disseminação); risco de ceratoconjuntivite no profissional; usar óculos de proteção. Profilaxia com aciclovir pode ser indicada antes de cirurgias extensas.' });
  }

  // ── Comportamental ───────────────────────────────────────────────
  if (gh.smoker) {
    medicalAlerts.push({ severity: 'medium', text: 'Fumante — risco 3-6x maior de doença periodontal; cicatrização comprometida; risco aumentado de osteíte alveolar pós-extração; taxa de falha de implantes aumentada. Orientar cessação.' });
  }
  if (gh.alcoholUse) {
    medicalAlerts.push({ severity: 'medium', text: 'Uso de álcool — metabolismo hepático de fármacos alterado; possível coagulopatia; reduzir dose de analgésicos (paracetamol: risco de hepatotoxicidade com álcool).' });
  }
  if (gh.drugDependency) {
    medicalAlerts.push({ severity: 'medium', text: 'Dependência química — risco de interações com analgésicos e sedativos; possível hepatopatia associada; checar status de hepatite B/C.' });
  }

  // ── Gestante ─────────────────────────────────────────────────────
  if (gh.pregnant) {
    medicalAlerts.push({ severity: 'high', text: 'Gestante — 1º trimestre: somente urgências; 2º trimestre: período mais seguro para procedimentos eletivos; 3º trimestre: posição semi-sentada (evitar síndrome da veia cava). EVITAR: radiografias desnecessárias, AAS, AINEs, tetraciclinas, metronidazol no 1º tri. Lidocaína + epinefrina: SEGURA.' });
  }

  // ── Medicamentos e alergias ──────────────────────────────────────
  if (medications.takesMedications && medications.medicationsList) {
    medicalAlerts.push({ severity: 'medium', text: `Medicamentos em uso: ${medications.medicationsList}` });
  }
  if (medications.hasAllergies && medications.allergiesList) {
    medicalAlerts.push({ severity: 'high', text: `Alergias declaradas: ${medications.allergiesList} — registrar no prontuário e verificar antes de toda prescrição ou procedimento.` });
  }

  // ── Observações livres ───────────────────────────────────────────
  if (gh.observations) {
    medicalAlerts.push({ severity: 'medium', text: `Observação do paciente: "${gh.observations}"` });
  }

  // ═══════════════════════════════════════════════════════════════════
  // ALERTAS ODONTOLÓGICOS
  // ═══════════════════════════════════════════════════════════════════

  if (oralSymptoms.toothMobility) {
    dentalAlerts.push({ severity: 'high', text: 'Mobilidade dentária — sugestiva de comprometimento periodontal avançado ou trauma; sondagem completa e radiografias indicadas.' });
  }
  if (oralSymptoms.gumBleeding) {
    dentalAlerts.push({ severity: 'high', text: 'Sangramento gengival — possível inflamação ou doença periodontal ativa; avaliar índice de sangramento à sondagem.' });
  }
  if (oralSymptoms.tmjPain) {
    dentalAlerts.push({ severity: 'high', text: 'Dor na ATM — investigar disfunção temporomandibular (DTM); exame funcional e imagem indicados.' });
  }
  if (oralSymptoms.bruxism) {
    dentalAlerts.push({ severity: 'medium', text: 'Bruxismo/apertamento — avaliar desgaste oclusal, musculatura mastigatória e necessidade de placa de mordida.' });
  }
  if (oralSymptoms.breakingTeeth) {
    dentalAlerts.push({ severity: 'medium', text: 'Dentes quebrando — investigar atividade de cárie, fragilidade estrutural ou parafunção.' });
  }
  if (oralSymptoms.sensitivity) {
    dentalAlerts.push({ severity: 'medium', text: 'Sensibilidade dentária — investigar exposição radicular, erosão, desgaste ou lesões cervicais.' });
  }
  if (oralSymptoms.missingTeeth) {
    dentalAlerts.push({ severity: 'medium', text: 'Dentes ausentes — avaliar espaço, reabsorção óssea e impacto oclusal.' });
  }
  if (oralSymptoms.badBreath) {
    dentalAlerts.push({ severity: 'low', text: 'Halitose — investigar origem: periodontal, dorso lingual, sistêmica ou refluxo.' });
  }
  if (dentalHistory.hadBadExperience) {
    dentalAlerts.push({ severity: 'medium', text: `Experiência odontológica negativa prévia${dentalHistory.badExperienceDescription ? ` — "${dentalHistory.badExperienceDescription}"` : ''}` });
  }
  if (dentalHistory.lastVisit === 'mais-de-2-anos' || dentalHistory.lastVisit === 'nunca-fui') {
    dentalAlerts.push({ severity: 'medium', text: 'Ausência prolongada de acompanhamento — avaliação diagnóstica completa recomendada (radiografias, sondagem, fotos).' });
  }

  // ═══════════════════════════════════════════════════════════════════
  // PONTOS DE COMUNICAÇÃO
  // ═══════════════════════════════════════════════════════════════════

  if (carePreferences.fearsTreatment) {
    communicationPoints.push({ severity: 'medium', text: 'Relata medo de tratamento — abordagem calma, anestesia efetiva, pausas quando necessário e comunicação progressiva são essenciais.' });
  }
  if (dentalHistory.hadBadExperience) {
    communicationPoints.push({ severity: 'medium', text: 'Histórico de experiência negativa — perguntar o que aconteceu e demonstrar como o protocolo será diferente hoje.' });
  }
  if (carePreferences.prefersDetailedExplanations === 'detailed') {
    communicationPoints.push({ severity: 'info', text: 'Prefere explicações detalhadas — dedicar tempo à comunicação; usar modelos, fotos ou esquemas se possível.' });
  } else if (carePreferences.prefersDetailedExplanations === 'objective') {
    communicationPoints.push({ severity: 'info', text: 'Prefere comunicação objetiva — ser direto e conciso, sem jargão técnico excessivo.' });
  }
  if (carePreferences.prefersTreatmentPlan === 'staged') {
    communicationPoints.push({ severity: 'info', text: 'Prefere receber o plano por etapas — apresentar prioridades sem sobrecarregar com todas as necessidades de uma vez.' });
  } else if (carePreferences.prefersTreatmentPlan === 'complete') {
    communicationPoints.push({ severity: 'info', text: 'Prefere visão completa do plano de tratamento desde o início.' });
  }
  if (carePreferences.mainConcerns.length > 0) {
    communicationPoints.push({ severity: 'info', text: `Principais preocupações do paciente: ${carePreferences.mainConcerns.join(', ')}.` });
  }
  if (mainComplaint.expectations) {
    communicationPoints.push({ severity: 'info', text: `Expectativa declarada: "${mainComplaint.expectations}"` });
  }

  // ═══════════════════════════════════════════════════════════════════
  // OPORTUNIDADES CLÍNICAS A INVESTIGAR
  // ═══════════════════════════════════════════════════════════════════

  if (oralSymptoms.gumBleeding || oralSymptoms.toothMobility || oralSymptoms.badBreath) {
    clinicalOpportunities.push({ severity: 'high', text: 'Múltiplos sinais de doença periodontal — avaliar sondagem completa, índice de sangramento e série radiográfica.' });
  }
  if (!aesthetics.satisfiedWithSmile && aesthetics.wantsToImprove.length > 0) {
    const items = aesthetics.wantsToImprove.join(', ');
    const p = aesthetics.priorityLevel === 'high' ? '(prioridade alta)' : aesthetics.priorityLevel === 'medium' ? '(prioridade média)' : '';
    clinicalOpportunities.push({ severity: aesthetics.priorityLevel === 'high' ? 'high' : 'medium', text: `Demanda estética — interesse em melhorar: ${items} ${p}`.trim() });
  }
  if (aesthetics.wantsToImprove.includes('cor')) {
    clinicalOpportunities.push({ severity: 'low', text: 'Interesse em clareamento — avaliar viabilidade e grau de sensibilidade prévia.' });
  }
  if (aesthetics.wantsToImprove.includes('alinhamento') && !dentalHistory.hasOrthodontics) {
    clinicalOpportunities.push({ severity: 'low', text: 'Interesse em alinhamento sem histórico ortodôntico — avaliar indicação de ortodontia ou alternativas (facetas, onlays).' });
  }
  if (oralSymptoms.missingTeeth && !dentalHistory.hasImplants) {
    clinicalOpportunities.push({ severity: 'medium', text: 'Dentes ausentes sem histórico de implantes — verificar interesse e avaliar viabilidade de reabilitação implanto-suportada.' });
  }
  if (oralSymptoms.bruxism || oralSymptoms.tmjPain) {
    clinicalOpportunities.push({ severity: 'medium', text: 'Bruxismo/ATM — avaliar necessidade de placa oclusal e eventual encaminhamento para tratamento de DTM.' });
  }
  if (gh.osteoporosis && !dentalHistory.hasImplants) {
    clinicalOpportunities.push({ severity: 'high', text: 'Osteoporose — confirmar uso de bisfosfonatos antes de qualquer planejamento de extração, implante ou cirurgia óssea.' });
  }
  if (gh.smoker) {
    clinicalOpportunities.push({ severity: 'medium', text: 'Fumante — oportunidade de aconselhamento sobre cessação do tabagismo e impacto na saúde bucal e sucesso de implantes.' });
  }
  if (dentalHistory.lastVisit === 'mais-de-1-ano' || dentalHistory.lastVisit === 'mais-de-2-anos' || dentalHistory.lastVisit === 'nunca-fui') {
    clinicalOpportunities.push({ severity: 'medium', text: 'Retorno após longa ausência — propor protocolo de diagnóstico completo: radiografias, sondagem, fotos e plano global.' });
  }

  // ═══════════════════════════════════════════════════════════════════
  // PERGUNTAS SUGERIDAS PARA A CONSULTA
  // ═══════════════════════════════════════════════════════════════════

  if (mainComplaint.hasPain) {
    suggestedQuestions.push('A dor é espontânea ou apenas provocada? É contínua ou intermitente? Acorda à noite com ela?');
  }
  if (gh.hypertension) {
    suggestedQuestions.push('Está controlando bem a pressão? Tomou o medicamento hoje? Qual foi a última aferição?');
  }
  if (gh.diabetes) {
    suggestedQuestions.push('O diabetes está controlado? Qual foi o resultado da última hemoglobina glicada (HbA1c)?');
  }
  if (gh.pacemaker) {
    suggestedQuestions.push('Qual é o modelo e marca do marca-passo? O cardiologista tem alguma restrição específica para procedimentos odontológicos?');
  }
  if (gh.artificialHeartValve || gh.congenitalHeartDefect) {
    suggestedQuestions.push('Seu cardiologista recomenda profilaxia antibiótica para procedimentos dentários? Tem laudo ou orientação por escrito?');
  }
  if (gh.osteoporosis) {
    suggestedQuestions.push('Você usa ou já usou bisfosfonatos (Fosamax, Actonel, Zometa, Bonviva, Aclasta)? Há quanto tempo? Já fez alguma pausa?');
  }
  if (gh.reactionToAnesthesia) {
    suggestedQuestions.push(`A reação à anestesia foi uma intolerância leve ou uma reação grave (anafilaxia)? Tem documentação médica?`);
  }
  if (gh.hepatitis || gh.liverDisease) {
    suggestedQuestions.push('A hepatite está em fase ativa? Tem exames recentes (TGO/TGP, plaquetas, TP)?');
  }
  if (gh.epilepsy) {
    suggestedQuestions.push('Com que frequência ocorrem as crises? Está em uso regular de anticonvulsivante? Há gatilhos conhecidos?');
  }
  if (gh.asthma) {
    suggestedQuestions.push('Você tem seu broncodilatador (bombinha) hoje? Com que frequência usa? Tem asma controlada ou com crises frequentes?');
  }
  if (dentalHistory.hadBadExperience) {
    suggestedQuestions.push('O que aconteceu naquela consulta? O que posso fazer hoje para que você se sinta mais seguro(a)?');
  }
  if (medications.hasAllergies && medications.allergiesList) {
    suggestedQuestions.push(`Sobre a alergia a ${medications.allergiesList}: foi intolerância ou reação grave (anafilaxia)? Tem registro médico?`);
  }
  if (!aesthetics.satisfiedWithSmile) {
    suggestedQuestions.push(`O que mais incomoda no seu sorriso?${aesthetics.mainConcern ? ` (Relatou: "${aesthetics.mainConcern}")` : ''}`);
  }
  if (suggestedQuestions.length === 0) {
    suggestedQuestions.push('Esta é sua primeira consulta conosco? Como tomou conhecimento do consultório?');
    suggestedQuestions.push('Há algo que não foi mencionado no formulário que considera importante eu saber?');
  }

  // ═══════════════════════════════════════════════════════════════════
  // RESUMO RÁPIDO
  // ═══════════════════════════════════════════════════════════════════

  const ageStr = age ? `, ${age} anos` : '';
  const profStr = identification.profession ? ` — ${identification.profession}` : '';

  const complaints: string[] = [];
  if (mainComplaint.hasPain) complaints.push('dor');
  if (mainComplaint.hasAestheticConcern) complaints.push('queixa estética');
  if (mainComplaint.hasMasticationDifficulty) complaints.push('dificuldade mastigatória');

  const conditions: string[] = [];
  if (gh.hypertension) conditions.push('hipertensão');
  if (gh.diabetes) conditions.push('diabetes');
  if (gh.heartDisease || gh.anginaPectoris || gh.heartAttack) conditions.push('cardiopatia');
  if (gh.artificialHeartValve) conditions.push('válvula artificial');
  if (gh.pacemaker) conditions.push('marca-passo');
  if (gh.hemophilia || gh.prolongedBleeding) conditions.push('distúrbio de coagulação');
  if (gh.osteoporosis) conditions.push('osteoporose');
  if (gh.radiotherapy) conditions.push('radioterapia');
  if (gh.chemotherapy) conditions.push('quimioterapia');
  if (gh.oncologicalTreatment) conditions.push('oncológico');
  if (gh.pregnant) conditions.push('gestante');
  if (gh.hivPositive) conditions.push('HIV+');
  if (gh.asthma) conditions.push('asma');
  if (gh.latexAllergy) conditions.push('alergia ao látex');
  if (gh.epilepsy) conditions.push('epilepsia');

  let quickSummary = `${identification.fullName || 'Paciente'}${ageStr}${profStr}. `;

  if (mainComplaint.motivation) {
    quickSummary += `Queixa principal: "${mainComplaint.motivation}"`;
    if (mainComplaint.duration && DURATION_LABELS[mainComplaint.duration]) {
      quickSummary += ` (há ${DURATION_LABELS[mainComplaint.duration]})`;
    }
    quickSummary += '. ';
  }

  if (complaints.length > 0) quickSummary += `Relata ${complaints.join(', ')}. `;
  if (conditions.length > 0) quickSummary += `Condições sistêmicas: ${conditions.join(', ')}. `;

  const highMed = medicalAlerts.filter(a => a.severity === 'high').length;
  const highDent = dentalAlerts.filter(a => a.severity === 'high').length;
  if (highMed > 0 || highDent > 0) {
    quickSummary += `Atenção: ${highMed} alerta(s) médico(s) e ${highDent} alerta(s) odontológico(s) de alta prioridade.`;
  } else {
    quickSummary += 'Sem alertas críticos identificados no questionário pré-consulta.';
  }

  return { quickSummary, medicalAlerts, dentalAlerts, communicationPoints, clinicalOpportunities, suggestedQuestions };
}

export const LAST_VISIT_LABELS: Record<string, string> = {
  'menos-6-meses': 'Menos de 6 meses',
  '6-12-meses': '6 a 12 meses',
  'mais-de-1-ano': 'Mais de 1 ano',
  'mais-de-2-anos': 'Mais de 2 anos',
  'nunca-fui': 'Nunca fui ao dentista',
};

export const DURATION_LABELS_EXPORT: Record<string, string> = {
  'menos-1-semana': 'Menos de 1 semana',
  '1-4-semanas': '1 a 4 semanas',
  '1-3-meses': '1 a 3 meses',
  '3-6-meses': '3 a 6 meses',
  'mais-6-meses': 'Mais de 6 meses',
  'nao-preciso': 'Não sei precisar',
};
