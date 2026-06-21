import { FormData } from '../types/form';

// ── Helpers ───────────────────────────────────────────────────────────────────

function calcAge(birthDate: string): string {
  if (!birthDate) return '';
  const birth = new Date(birthDate + 'T12:00:00');
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return `${age} anos`;
}

function listOrNone(items: string[], noneLabel = 'sem alterações referidas'): string {
  return items.length > 0 ? items.join(', ') : noneLabel;
}

// ── Gerador principal ─────────────────────────────────────────────────────────

export function buildNarrativeText(formData: FormData): string {
  const { identification: id, mainComplaint: mc, generalHealth: gh,
    medications: med, dentalHistory: dh, oralSymptoms: os,
    aesthetics: ae, carePreferences: cp, consent } = formData;

  const today = new Date().toLocaleDateString('pt-BR');
  const L: string[] = [];   // linhas do texto final

  const add  = (s: string) => L.push(s);
  const gap  = ()           => L.push('');
  const rule = ()           => L.push('─'.repeat(52));

  // ── Cabeçalho ──────────────────────────────────────────────────────────────
  add('ANAMNESE ODONTOLÓGICA');
  add(`Data: ${today}`);
  rule();
  gap();

  // ── 1. Identificação ───────────────────────────────────────────────────────
  add('1. IDENTIFICAÇÃO');
  const age = calcAge(id.birthDate);
  const idParts: string[] = [id.fullName || 'Nome não informado'];
  if (age) idParts.push(age);
  if (id.profession) idParts.push(id.profession);
  add(idParts.join(', ') + '.');

  if (id.birthDate)
    add(`Nascimento: ${new Date(id.birthDate + 'T12:00:00').toLocaleDateString('pt-BR')}.`);

  const contactParts: string[] = [];
  if (id.phone)  contactParts.push(`Tel.: ${id.phone}`);
  if (id.email)  contactParts.push(`E-mail: ${id.email}`);
  if (id.preferredContact) {
    const ch: Record<string, string> = { whatsapp: 'WhatsApp', email: 'E-mail', phone: 'Telefone', sms: 'SMS' };
    contactParts.push(`Canal preferido: ${ch[id.preferredContact] ?? id.preferredContact}`);
  }
  if (contactParts.length) add(contactParts.join('  |  ') + '.');

  if (id.weight || id.height) {
    const physParts: string[] = [];
    if (id.weight) physParts.push(`Peso: ${id.weight} kg`);
    if (id.height) physParts.push(`Altura: ${id.height} cm`);
    if (id.weight && id.height) {
      const hm = parseFloat(id.height) / 100;
      const bmi = Math.round(parseFloat(id.weight) / (hm * hm) * 10) / 10;
      if (!isNaN(bmi)) physParts.push(`IMC: ${bmi}`);
    }
    add(physParts.join('  |  ') + '.');
  }
  gap();

  // ── 2. Queixa Principal ────────────────────────────────────────────────────
  add('2. QUEIXA PRINCIPAL');
  if (mc.motivation)  add(`Motivo da consulta: ${mc.motivation}.`);
  if (mc.duration)    add(`Duração: ${mc.duration}.`);
  const refere: string[] = [];
  if (mc.hasPain === true)                  refere.push('dor');
  if (mc.hasAestheticConcern === true)      refere.push('preocupação estética');
  if (mc.hasMasticationDifficulty === true) refere.push('dificuldade mastigatória');
  if (refere.length)  add(`Refere: ${refere.join(', ')}.`);
  if (mc.expectations) add(`Expectativas: ${mc.expectations}.`);
  if (!mc.motivation && !mc.duration && !refere.length && !mc.expectations)
    add('Não informada.');
  gap();

  // ── 3. Antecedentes Médicos ────────────────────────────────────────────────
  add('3. ANTECEDENTES MÉDICOS GERAIS');

  // Cardiovascular
  const cardio: string[] = [];
  if (gh.heartDisease)          cardio.push('doença cardíaca');
  if (gh.congestiveHeart)       cardio.push('insuficiência cardíaca congestiva');
  if (gh.heartAttack)           cardio.push('infarto do miocárdio');
  if (gh.anginaPectoris)        cardio.push('angina pectoris');
  if (gh.hypertension)          cardio.push('hipertensão arterial');
  if (gh.heartMurmur)           cardio.push('sopro cardíaco');
  if (gh.mitralValveProlapse)   cardio.push('prolapso de válvula mitral');
  if (gh.rheumaticFever)        cardio.push('febre reumática');
  if (gh.congenitalHeartDefect) cardio.push('defeito cardíaco congênito');
  if (gh.artificialHeartValve)  cardio.push('válvula cardíaca artificial');
  if (gh.arrhythmia)            cardio.push('arritmia');
  if (gh.pacemaker)             cardio.push('marca-passo');
  if (gh.heartSurgery)          cardio.push('cirurgia cardíaca prévia');
  if (gh.stroke)                cardio.push('AVC/derrame cerebral');
  if (gh.aneurysm)              cardio.push('aneurisma');
  add(`Cardiovascular: ${listOrNone(cardio)}.`);

  // Hematológico
  const hema: string[] = [];
  if (gh.anemia)            hema.push('anemia');
  if (gh.hemophilia)        hema.push('hemofilia');
  if (gh.prolongedBleeding) hema.push('sangramento prolongado');
  if (gh.leukemia)          hema.push('leucemia');
  if (gh.bloodTransfusion)  hema.push('transfusão de sangue');
  add(`Hematológico: ${listOrNone(hema)}.`);

  // Neural/Sensorial
  const neural: string[] = [];
  if (gh.epilepsy)             neural.push('epilepsia');
  if (gh.fainting)             neural.push('desmaios/síncope');
  if (gh.severeHeadaches)      neural.push('cefaleia intensa');
  if (gh.glaucoma)             neural.push('glaucoma');
  if (gh.psychiatricTreatment) neural.push('tratamento psiquiátrico');
  add(`Neural/Sensorial: ${listOrNone(neural)}.`);

  // Gastrointestinal
  const gastro: string[] = [];
  if (gh.stomachUlcer) gastro.push('úlcera péptica');
  if (gh.gastritis)    gastro.push('gastrite');
  if (gh.reflux)       gastro.push('refluxo gastroesofágico (DRGE)');
  if (gh.hepatitis)    gastro.push('hepatite');
  if (gh.liverDisease) gastro.push('doença hepática');
  if (gh.cirrhosis)    gastro.push('cirrose');
  add(`Gastrointestinal: ${listOrNone(gastro)}.`);

  // Respiratório
  const resp: string[] = [];
  if (gh.allergicRhinitis)    resp.push('rinite alérgica');
  if (gh.asthma)              resp.push('asma');
  if (gh.tuberculosis)        resp.push('tuberculose');
  if (gh.breathingDifficulty) resp.push('dificuldade respiratória');
  if (gh.chronicCough)        resp.push('tosse crônica');
  if (gh.oralBreather)        resp.push('respirador oral');
  add(`Respiratório: ${listOrNone(resp)}.`);

  // Endócrino/Metabólico
  const endoc: string[] = [];
  if (gh.diabetes)        endoc.push('diabetes mellitus');
  if (gh.thyroidProblem)  endoc.push('problema de tireoide');
  if (gh.osteoporosis)    endoc.push('osteoporose');
  add(`Endócrino/Metabólico: ${listOrNone(endoc)}.`);

  // Outras condições
  const outras: string[] = [];
  if (gh.hivPositive)          outras.push('HIV positivo');
  if (gh.std)                  outras.push('DST');
  if (gh.kidneyProblem)        outras.push('problema renal');
  if (gh.latexAllergy)         outras.push('alergia a látex');
  if (gh.jointProblems)        outras.push('problemas articulares');
  if (gh.artificialJoints)     outras.push('articulação artificial');
  if (gh.herpes)               outras.push('herpes');
  if (gh.tumorOrCancer)        outras.push('tumor/câncer');
  if (gh.oncologicalTreatment) outras.push('em tratamento oncológico');
  if (gh.radiotherapy)         outras.push('radioterapia');
  if (gh.chemotherapy)         outras.push('quimioterapia');
  if (gh.smoker)               outras.push('tabagista');
  if (gh.alcoholUse)           outras.push('uso de álcool');
  if (gh.drugDependency)       outras.push('dependência química');
  if (outras.length) add(`Outras: ${outras.join(', ')}.`);

  // Perguntas específicas relevantes
  const specifics: string[] = [];
  if (gh.underMedicalCare === true)      specifics.push('em acompanhamento médico ativo');
  if (gh.cortisoneLast12Months === true) specifics.push('uso de cortisona nos últimos 12 meses');
  if (gh.pregnant === true)              specifics.push('GESTANTE');
  if (gh.chestPainOnExertion === true)   specifics.push('dor torácica ao esforço');
  if (gh.ankleSwelling === true)         specifics.push('edema em tornozelos');
  if (gh.sleepWithMultiplePillows === true) specifics.push('dorme com múltiplos travesseiros');
  if (gh.intentionalWeightLoss === true) specifics.push('perda de peso intencional recente');
  if (specifics.length) add(`Outras informações: ${specifics.join('; ')}.`);

  if (gh.reactionToAnesthesia === true)
    add(`Reação prévia a anestesia: SIM${gh.anesthesiaDetails ? ` — ${gh.anesthesiaDetails}` : ''}.`);
  if (gh.priorSurgery === true)
    add(`Cirurgia prévia: SIM${gh.surgeryDetails ? ` — ${gh.surgeryDetails}` : ''}.`);
  if (gh.everHospitalized === true)
    add(`Internação hospitalar: SIM${gh.lastHospitalizationDate ? ` — ${gh.lastHospitalizationDate}` : ''}.`);
  if (gh.observations)
    add(`Observações do paciente: "${gh.observations}".`);
  gap();

  // ── 4. Medicamentos e Alergias ─────────────────────────────────────────────
  add('4. MEDICAMENTOS E ALERGIAS');
  if (med.takesMedications === true)
    add(`Medicamentos em uso: ${med.medicationsList || 'listagem não preenchida'}.`);
  else if (med.takesMedications === false)
    add('Nega uso de medicamentos.');
  else
    add('Uso de medicamentos: não informado.');

  if (med.hasAllergies === true)
    add(`Alergias declaradas: ${med.allergiesList || 'listagem não preenchida'}.`);
  else if (med.hasAllergies === false)
    add('Nega alergias conhecidas.');
  else
    add('Alergias: não informado.');
  gap();

  // ── 5. Histórico Odontológico ──────────────────────────────────────────────
  add('5. HISTÓRICO ODONTOLÓGICO');
  if (dh.lastVisit) add(`Última consulta odontológica: ${dh.lastVisit}.`);
  const dental: string[] = [];
  if (dh.hasImplants === true)             dental.push('implantes osseointegrados');
  if (dh.hasCrownsOrVeneers === true)      dental.push('coroas ou facetas');
  if (dh.hasPeriodontalTreatment === true) dental.push('tratamento periodontal prévio');
  if (dh.hasOrthodontics === true)         dental.push('ortodontia');
  if (dental.length) add(`Tratamentos realizados: ${dental.join(', ')}.`);
  if (dh.hadBadExperience === true)
    add(`Experiência negativa prévia: SIM${dh.badExperienceDescription ? ` — "${dh.badExperienceDescription}"` : ''}.`);
  if (!dh.lastVisit && !dental.length && !dh.hadBadExperience)
    add('Histórico não informado.');
  gap();

  // ── 6. Sintomas Bucais ─────────────────────────────────────────────────────
  add('6. SINTOMAS BUCAIS ATUAIS');
  const sintomas: string[] = [];
  if (os.gumBleeding)      sintomas.push('sangramento gengival');
  if (os.sensitivity)      sintomas.push('sensibilidade dentária');
  if (os.painWhenChewing)  sintomas.push('dor ao mastigar');
  if (os.breakingTeeth)    sintomas.push('dentes quebrando');
  if (os.bruxism)          sintomas.push('bruxismo/apertamento dental');
  if (os.tmjPain)          sintomas.push('dor na ATM');
  if (os.badBreath)        sintomas.push('halitose');
  if (os.toothMobility)    sintomas.push('mobilidade dentária');
  if (os.missingTeeth)     sintomas.push('dentes ausentes');
  add(sintomas.length > 0
    ? `Refere: ${sintomas.join(', ')}.`
    : 'Nega sintomas bucais no momento.');
  gap();

  // ── 7. Estética e Expectativas ─────────────────────────────────────────────
  add('7. ESTÉTICA E EXPECTATIVAS');
  if (ae.satisfiedWithSmile === true)        add('Satisfeito(a) com o sorriso atual.');
  else if (ae.satisfiedWithSmile === false)  add('Insatisfeito(a) com o sorriso atual.');
  if (ae.wantsToImprove?.length)
    add(`Deseja melhorar: ${ae.wantsToImprove.join(', ')}.`);
  if (ae.mainConcern)
    add(`Principal preocupação estética: ${ae.mainConcern}.`);
  if (ae.priorityLevel) {
    const p: Record<string, string> = { high: 'alta', medium: 'média', low: 'baixa' };
    add(`Prioridade para tratamento estético: ${p[ae.priorityLevel] ?? ae.priorityLevel}.`);
  }
  if (!ae.satisfiedWithSmile && !ae.wantsToImprove?.length && !ae.mainConcern)
    add('Não informado.');
  gap();

  // ── 8. Preferências de Atendimento ────────────────────────────────────────
  add('8. PREFERÊNCIAS DE ATENDIMENTO');
  if (cp.prefersDetailedExplanations)
    add(`Comunicação: ${cp.prefersDetailedExplanations === 'detailed' ? 'prefere explicações detalhadas' : 'prefere comunicação objetiva'}.`);
  if (cp.fearsTreatment === true)
    add('Refere ansiedade ou medo relacionado ao tratamento odontológico.');
  if (cp.mainConcerns?.length)
    add(`Preocupações principais: ${cp.mainConcerns.join(', ')}.`);
  if (cp.prefersTreatmentPlan)
    add(`Preferência de plano: ${cp.prefersTreatmentPlan === 'complete' ? 'plano completo de uma vez' : 'tratamento em etapas'}.`);
  if (!cp.prefersDetailedExplanations && !cp.fearsTreatment && !cp.mainConcerns?.length && !cp.prefersTreatmentPlan)
    add('Não informado.');
  gap();

  // ── Rodapé ─────────────────────────────────────────────────────────────────
  rule();
  add(`Consentimento informado: ${consent.agreed ? 'Assinado digitalmente pelo paciente' : 'Pendente'}.`);
  add(`Ficha gerada em: ${new Date().toLocaleString('pt-BR')}.`);

  return L.join('\n');
}
