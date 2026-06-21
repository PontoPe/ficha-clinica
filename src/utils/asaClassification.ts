import { FormData } from '../types/form';

export type ASAClass = 'I' | 'II' | 'III' | 'IV';

export interface ASAResult {
  class: ASAClass;
  reasons: string[];          // chips curtos — fatores determinantes
  description: string;        // frase resumo da classe
  rationale: string;          // NOVO: explicação clínica detalhada do porquê
}

// ── Notas clínicas odontológicas por condição ─────────────────────────────────
// Usadas tanto na justificativa quanto em exibição expandida
const CONDITION_NOTES: Record<string, string> = {
  // ASA IV
  'Hemofilia':
    'Risco cirúrgico grave — coagulação severamente comprometida. Somente emergências, com reposição de fator disponível.',
  'Leucemia ativa':
    'Imunossupressão intensa e plaquetopenia. Somente emergências, com suporte hematológico.',
  'Cirrose avançada':
    'Coagulação e metabolismo de fármacos gravemente comprometidos. Somente emergências em ambiente hospitalar.',
  'Infarto prévio com dor torácica aos esforços (isquemia ativa provável)':
    'Isquemia miocárdica ativa provável. Contraindicado qualquer procedimento eletivo — encaminhar para cardiologia imediatamente.',

  // ASA III
  'Infarto do miocárdio prévio — verificar se < 3 meses (ASA IV) ou > 3 meses':
    'Se < 3 meses do evento: ASA IV — adiar todo procedimento eletivo. Se > 3 meses e assintomático: proceder com monitoramento de PA/FC, sessões curtas e limitação de epinefrina (máx. 0,036 mg).',
  'Insuficiência cardíaca congestiva':
    'Manter paciente semi-reclinado (< 45°). Risco de edema agudo de pulmão. Monitorar saturação e PA. Evitar grandes volumes de fluido.',
  'Angina pectoris':
    'Ter nitroglicerina spray disponível. Sessões curtas e sem estresse. Limitar epinefrina a 0,036 mg. Monitorar PA e FC.',
  'Cardiopatia':
    'Avaliação cardiológica pré-procedimento obrigatória. Monitorar sinais vitais. Sessões curtas.',
  'AVC / Acidente Vascular Cerebral prévio':
    'Investigar anticoagulantes em uso (risco de sangramento). Verificar déficits neurológicos. Manter PA estável.',
  'Marca-passo cardíaco':
    'Evitar bisturi elétrico (eletrocautério) e alguns equipamentos de ultrassom — podem interferir no dispositivo. Confirmar compatibilidade com cardiology antes.',
  'Arritmia cardíaca significativa':
    'ECG recente recomendado. Cuidado com epinefrina — pode precipitar taquicardia ou fibrilação. Monitorar FC durante o atendimento.',
  'Válvula cardíaca artificial':
    'Profilaxia antibiótica obrigatória conforme protocolo AHA (amoxicilina 2 g VO 30–60 min antes do procedimento).',
  'Cardiopatia congênita':
    'Verificar protocolo de profilaxia antibiótica com cardiologista. Risco varia conforme tipo e correção cirúrgica prévia.',
  'Aneurisma':
    'Procedimentos eletivos contraindicados sem clearance médico. Qualquer aumento de PA pode ser fatal. Evitar vasoconstritor em doses elevadas.',
  'Dor torácica aos esforços sem diagnóstico cardíaco confirmado':
    'Investigar causa antes de qualquer procedimento. Possível isquemia miocárdica não diagnosticada — risco de evento cardiovascular.',
  'Possível ICC não diagnosticada (≥ 2 sinais: edema, ortopneia, dispneia)':
    'Encaminhar para avaliação cardiológica antes de procedimentos eletivos. Posição semi-reclinada. Monitorar saturação.',
  'Hepatite':
    'Biossegurança máxima. Metabolismo de anestésicos e analgésicos pode estar comprometido. Evitar hepatotóxicos (paracetamol em doses altas).',
  'Doença hepática':
    'Coagulação pode estar comprometida. Verificar INR/TP antes de cirurgias. Evitar hepatotóxicos.',
  'HIV positivo':
    'Biossegurança rigorosa. Risco de infecção oportunista aumentado. Investigar CD4 e carga viral — se imunossupressão grave, profilaxia antibiótica pode ser necessária.',
  'Tratamento oncológico ativo':
    'Verificar contagem de neutrófilos (< 1.000/mm³ → adiar) e plaquetas (< 50.000 → risco cirúrgico). Mucosite e infecções oportunistas frequentes.',
  'Radioterapia':
    'Se cabeça e pescoço: risco de osteorradionecrose — extrações e implantes na área irradiada são de alto risco. Encaminhar para buco-maxilo.',
  'Quimioterapia':
    'Adiar procedimentos eletivos durante ciclo ativo. Verificar mielossupressão. Xerostomia e mucosite são comuns e alteram o plano de tratamento.',
  'Dependência química':
    'Tolerância alterada a sedativos e anestésicos. Risco cardiovascular aumentado (cocaína/estimulantes: contraindicam epinefrina). Investigar substância em uso.',
  'Epilepsia':
    'Verificar nível sérico e adesão ao anticonvulsivante. Fenitoína → hiperplasia gengival. Valproato → inibição plaquetária. Ter benzodiazepínico disponível para crise.',
  'Tuberculose':
    'TB ativa: contraindicado atendimento eletivo (risco de contaminação). Ventilação adequada e EPI completo. Confirmar tratamento e negativação antes de prosseguir.',
  'Dificuldade respiratória':
    'Manter paciente semi-reclinado. Ter oxigênio e broncodilatador disponíveis. Investigar causa antes de sedação.',
  'Distúrbio de coagulação / sangramento prolongado':
    'Verificar INR, tempo de sangramento e plaquetas antes de procedimentos cirúrgicos. Hemostasia local reforçada. Não suspender anticoagulante sem orientação médica.',

  // ASA II
  'Hipertensão (verificar se controlada; PA ≥ 160/100 → adiar)':
    'Medir PA no início de cada consulta. Adiar se PA sistólica ≥ 160 ou diastólica ≥ 100 mmHg. Limitar epinefrina a 0,036 mg (2 tubetes 1:100.000). Sessões sem estresse.',
  'Diabetes (verificar controle; HbA1c ideal < 7 %)':
    'Agendar pela manhã, após refeição. Manter glicosímetro disponível. HbA1c > 9% → adiar procedimentos cirúrgicos. Maior risco de infecção e cicatrização lenta.',
  'Doença de tireoide':
    'Em eutireoidismo controlado: sem restrição. Hipotireoidismo não controlado: sensibilidade aumentada a sedativos e anestésicos. Hipertireoidismo não controlado: interação com epinefrina → evitar.',
  'Rinite alérgica':
    'Anti-histamínicos de uso contínuo podem causar xerostomia. Verificar se o paciente usa corticoide intranasal — interação com PA é mínima.',
  'Asma (leve / controlada)':
    'Ter broncodilatador de resgate disponível na consulta. Evitar AINEs (ibuprofeno, diclofenaco) em asmáticos sensíveis à aspirina. Se sulfito for fator desencadeante, preferir anestésico sem metabissulfito (mepivacaína 3%, prilocaína).',
  'Tabagismo':
    'Cicatrização cirúrgica comprometida (vasoconstrição periférica). Maior risco de alveolite seca, periimplantite e recidiva periodontal. Orientar cessação.',
  'Gestante':
    'Preferir 2º trimestre para procedimentos eletivos. Posição semi-reclinada (evitar síndrome da veia cava). Radiografia com proteção abdominal apenas se necessária. Anestesia local com epinefrina é segura em doses habituais.',
  'Anemia':
    'Cuidado com hemostasia cirúrgica. Verificar Hb antes de cirurgias maiores. Anemia grave pode comprometer cicatrização e tolerância ao procedimento.',
  'Sopro cardíaco':
    'Verificar com médico se há necessidade de profilaxia antibiótica. Sopros inocentes (funcionais) não requerem profilaxia. Sopros patológicos com lesão estrutural podem exigir.',
  'Prolapso da válvula mitral':
    'Protocolos atuais (AHA 2007) raramente indicam profilaxia antibiótica para PVM sem regurgitação significativa. Confirmar com cardiologista.',
  'Febre reumática prévia':
    'Verificar se há cardiopatia reumática residual. Se houver, profilaxia antibiótica conforme protocolo. Febre reumática isolada (sem sequela cardíaca) não exige profilaxia.',
  'Osteoporose':
    'INVESTIGAR USE OF BISPHOSPHONATE — risco de MRONJ (Medication-Related Osteonecrosis of the Jaw) em procedimentos invasivos. Se em uso de bifosfonato: ver nota de alerta específica.',
  'Articulações artificiais':
    'Protocolos atuais (AAOS/ADA) geralmente NÃO recomendam profilaxia antibiótica de rotina para próteses articulares. Confirmar com ortopedista em casos de imunossupressão ou prótese recente (< 2 anos).',
  'Problema renal':
    'Evitar AINEs (nefrotóxicos) e antibióticos aminoglicosídeos. Verificar se está em diálise — ajuste de dose necessário. Metabólitos de anestésicos podem acumular.',
  'Tratamento psiquiátrico':
    'Antidepressivos tricíclicos (ADT): contraindicam epinefrina em doses elevadas (risco de hipertensão grave). ISRSs: menor risco, mas verificar interação. Xerostomia frequente com psicotrópicos — monitorar saúde dental.',
  'Uso de álcool':
    'Hepatotoxicidade aumentada com paracetamol em alcoólatras crônicos — preferir AINE. Tolerância alterada a sedativos. Coagulação pode estar comprometida. Verificar função hepática.',
  'Tumor / câncer (sem tratamento ativo declarado)':
    'Investigar estágio e se há uso de bifosfonatos (risco de MRONJ) ou imunossupressores. Confirmar com oncologista antes de procedimentos invasivos.',
  'Úlcera gástrica':
    'Preferir paracetamol a AINEs (ibuprofeno, diclofenaco, aspirina) para analgesia. AINEs pioram ulcera gástrica.',
  'Gastrite':
    'Cuidado com AINEs — podem agravar quadro. Preferir paracetamol.',
  'DST relatada':
    'Biossegurança reforçada. Verificar se há lesões bucais ativas (sífilis, HPV, gonorreia faríngea). Adiar procedimentos eletivos em fase aguda.',
  'Herpes':
    'Adiar procedimentos em fase aguda (vesículas ativas). Risco de disseminação por manipulação. Em fase latente: sem restrição.',
  'Glaucoma':
    'Evitar anticolinérgicos e alguns vasodilatadores. Verificar medicação ocular — alguns colírios (análogos de prostaglandina) não têm interação relevante.',
  'Problemas articulares':
    'Posicionamento cuidadoso na cadeira — pausas frequentes. Artrite de ATM pode dificultar abertura bucal.',
  'Síncope / desmaio prévio':
    'Atender em posição semi-reclinada, nunca em posição supina imediata. Pré-medicar com ansiolítico se necessário. Ter monitoramento de PA disponível.',
  'Reação prévia a anestésico':
    'INVESTIGAR O TIPO DE REAÇÃO antes de qualquer injeção. Reação alérgica verdadeira à amida é rara — geralmente é reação vasovagal ou ao vasoconstritor. Teste cutâneo se houver dúvida.',
  'Corticoterapia nos últimos 12 meses':
    'Risco de insuficiência adrenal em procedimentos maiores. Pode ser necessária suplementação de cortisol (protocolo Regimes) antes de cirurgias — consultar médico.',
  'Alergias medicamentosas declaradas':
    'Verificar cruzamento com fármacos odontológicos (penicilinas, AINEs, sulfitos). Perguntar sobre dipirona, ibuprofeno, penicilina — muito comuns na odontologia.',
  'Uso de medicamentos (avaliar condição de base)':
    'Investigar cada medicamento: verificar interações com anestésicos locais, vasoconstritores, AINEs e antibióticos. Consultar a tabela de medicamentos abaixo.',
};

// ── Geração da justificativa ──────────────────────────────────────────────────
function buildRationale(cls: ASAClass, reasons: string[]): string {
  if (cls === 'I') {
    return (
      'Nenhuma condição sistêmica, diagnóstico de base, alergia ou medicamento contínuo relevante ' +
      'foi identificado no questionário pré-consulta. ' +
      'O paciente é considerado saudável para os fins do atendimento odontológico. ' +
      'Todos os procedimentos podem ser realizados sem precauções sistêmicas adicionais.'
    );
  }

  const n = reasons.length;
  const lista = reasons.join('; ');

  if (cls === 'II') {
    return (
      `A classificação ASA II foi atribuída pela presença de ${n} fator(es) sistêmico(s) leve(s) ` +
      `ou bem controlado(s): ${lista}. ` +
      'Estas condições, quando adequadamente gerenciadas, não impõem limitações funcionais ' +
      'significativas ao atendimento odontológico. ' +
      'Procedimentos de rotina podem ser realizados observando as precauções específicas de cada condição ' +
      '(detalhadas abaixo). Recomenda-se verificar sinais vitais no início da consulta.'
    );
  }

  if (cls === 'III') {
    return (
      `A classificação ASA III foi atribuída pela presença de ${n} condição(ões) sistêmica(s) ` +
      `grave(s) com limitação funcional: ${lista}. ` +
      'O comprometimento sistêmico exige avaliação médica pré-procedimento para intervenções invasivas. ' +
      'Monitorar sinais vitais durante o atendimento, planejar sessões curtas e ter ' +
      'protocolo de emergência disponível. Comunicar-se com o médico assistente antes de procedimentos cirúrgicos.'
    );
  }

  // ASA IV
  return (
    `A classificação ASA IV foi atribuída pela presença de ${n} condição(ões) que representam ` +
    `ameaça constante à vida: ${lista}. ` +
    'Procedimentos odontológicos eletivos são CONTRAINDICADOS até estabilização médica. ' +
    'Somente emergências (alívio de dor aguda ou controle de infecção com risco de disseminação) ' +
    'podem ser consideradas, preferencialmente em ambiente hospitalar com suporte médico imediato disponível.'
  );
}

/**
 * Suggests ASA Physical Status Classification (I–IV) based on the patient's
 * self-reported health history. Classification follows ASA 2020 guidelines
 * adapted for the dental context.
 *
 * IMPORTANT: This is a screening tool only. The clinician must confirm the
 * classification during the clinical examination.
 */
export function getASAClass(formData: FormData): ASAResult {
  const gh  = formData.generalHealth;
  const med = formData.medications;

  const ivReasons:  string[] = [];
  const iiiReasons: string[] = [];
  const iiReasons:  string[] = [];

  // ── ASA IV — ameaça constante à vida ────────────────────────────────────────
  if (gh.hemophilia)
    ivReasons.push('Hemofilia');
  if (gh.leukemia)
    ivReasons.push('Leucemia ativa');
  if (gh.cirrhosis)
    ivReasons.push('Cirrose avançada');
  if (gh.heartAttack && gh.chestPainOnExertion)
    ivReasons.push('Infarto prévio com dor torácica aos esforços (isquemia ativa provável)');

  // ── ASA III — doença sistêmica grave com limitação funcional ────────────────
  if (gh.heartAttack && !gh.chestPainOnExertion)
    iiiReasons.push('Infarto do miocárdio prévio — verificar se < 3 meses (ASA IV) ou > 3 meses');
  if (gh.congestiveHeart)
    iiiReasons.push('Insuficiência cardíaca congestiva');
  if (gh.anginaPectoris)
    iiiReasons.push('Angina pectoris');
  if (gh.heartDisease && !gh.anginaPectoris)
    iiiReasons.push('Cardiopatia');
  if (gh.stroke)
    iiiReasons.push('AVC / Acidente Vascular Cerebral prévio');
  if (gh.pacemaker)
    iiiReasons.push('Marca-passo cardíaco');
  if (gh.arrhythmia)
    iiiReasons.push('Arritmia cardíaca significativa');
  if (gh.artificialHeartValve)
    iiiReasons.push('Válvula cardíaca artificial');
  if (gh.congenitalHeartDefect)
    iiiReasons.push('Cardiopatia congênita');
  if (gh.aneurysm)
    iiiReasons.push('Aneurisma');
  if (gh.chestPainOnExertion && !gh.heartAttack && !gh.heartDisease && !gh.anginaPectoris)
    iiiReasons.push('Dor torácica aos esforços sem diagnóstico cardíaco confirmado');
  const iccSignals = [gh.ankleSwelling, gh.sleepWithMultiplePillows, gh.chestPainOnExertion].filter(Boolean).length;
  if (iccSignals >= 2 && !gh.congestiveHeart && !gh.heartDisease)
    iiiReasons.push('Possível ICC não diagnosticada (≥ 2 sinais: edema, ortopneia, dispneia)');
  if (gh.hepatitis || gh.liverDisease)
    iiiReasons.push(gh.hepatitis ? 'Hepatite' : 'Doença hepática');
  if (gh.hivPositive)
    iiiReasons.push('HIV positivo');
  if (gh.oncologicalTreatment)
    iiiReasons.push('Tratamento oncológico ativo');
  if (gh.radiotherapy)
    iiiReasons.push('Radioterapia');
  if (gh.chemotherapy)
    iiiReasons.push('Quimioterapia');
  if (gh.drugDependency)
    iiiReasons.push('Dependência química');
  if (gh.epilepsy)
    iiiReasons.push('Epilepsia');
  if (gh.tuberculosis)
    iiiReasons.push('Tuberculose');
  if (gh.breathingDifficulty && !gh.asthma)
    iiiReasons.push('Dificuldade respiratória');
  if (gh.prolongedBleeding)
    iiiReasons.push('Distúrbio de coagulação / sangramento prolongado');

  // ── ASA II — doença sistêmica leve ou controlada ────────────────────────────
  if (gh.hypertension)
    iiReasons.push('Hipertensão (verificar se controlada; PA ≥ 160/100 → adiar)');
  if (gh.diabetes)
    iiReasons.push('Diabetes (verificar controle; HbA1c ideal < 7 %)');
  if (gh.thyroidProblem)
    iiReasons.push('Doença de tireoide');
  if (gh.allergicRhinitis)
    iiReasons.push('Rinite alérgica');
  if (gh.asthma)
    iiReasons.push('Asma (leve / controlada)');
  if (gh.smoker)
    iiReasons.push('Tabagismo');
  if (gh.pregnant)
    iiReasons.push('Gestante');
  if (gh.anemia)
    iiReasons.push('Anemia');
  if (gh.heartMurmur)
    iiReasons.push('Sopro cardíaco');
  if (gh.mitralValveProlapse)
    iiReasons.push('Prolapso da válvula mitral');
  if (gh.rheumaticFever)
    iiReasons.push('Febre reumática prévia');
  if (gh.osteoporosis)
    iiReasons.push('Osteoporose');
  if (gh.artificialJoints)
    iiReasons.push('Articulações artificiais');
  if (gh.kidneyProblem)
    iiReasons.push('Problema renal');
  if (gh.psychiatricTreatment)
    iiReasons.push('Tratamento psiquiátrico');
  if (gh.alcoholUse)
    iiReasons.push('Uso de álcool');
  if (gh.tumorOrCancer && !gh.oncologicalTreatment && !gh.radiotherapy && !gh.chemotherapy)
    iiReasons.push('Tumor / câncer (sem tratamento ativo declarado)');
  if (gh.stomachUlcer || gh.gastritis)
    iiReasons.push(gh.stomachUlcer ? 'Úlcera gástrica' : 'Gastrite');
  if (gh.std)
    iiReasons.push('DST relatada');
  if (gh.herpes)
    iiReasons.push('Herpes');
  if (gh.glaucoma)
    iiReasons.push('Glaucoma');
  if (gh.jointProblems)
    iiReasons.push('Problemas articulares');
  if (gh.fainting)
    iiReasons.push('Síncope / desmaio prévio');
  if (gh.reactionToAnesthesia)
    iiReasons.push('Reação prévia a anestésico');
  if (gh.cortisoneLast12Months)
    iiReasons.push('Corticoterapia nos últimos 12 meses');
  if (med.hasAllergies && med.allergiesList)
    iiReasons.push('Alergias medicamentosas declaradas');
  if (med.takesMedications && med.medicationsList)
    iiReasons.push('Uso de medicamentos (avaliar condição de base)');

  // ── Determinar classe ────────────────────────────────────────────────────────
  if (ivReasons.length > 0) {
    return {
      class: 'IV',
      reasons: ivReasons,
      rationale: buildRationale('IV', ivReasons),
      description:
        'Doença sistêmica grave com ameaça constante à vida. Procedimentos eletivos contraindicados — avaliar risco-benefício com equipe médica antes de qualquer intervenção.',
    };
  }

  if (iiiReasons.length > 0) {
    return {
      class: 'III',
      reasons: iiiReasons,
      rationale: buildRationale('III', iiiReasons),
      description:
        'Doença sistêmica grave com limitação funcional. Avaliação médica pré-procedimento recomendada para intervenções invasivas.',
    };
  }

  if (iiReasons.length > 0) {
    return {
      class: 'II',
      reasons: iiReasons,
      rationale: buildRationale('II', iiReasons),
      description:
        'Doença sistêmica leve ou bem controlada. Procedimentos de rotina podem ser realizados com as precauções específicas indicadas.',
    };
  }

  return {
    class: 'I',
    reasons: [],
    rationale: buildRationale('I', []),
    description:
      'Paciente saudável sem condições sistêmicas identificadas. Sem restrições para procedimentos odontológicos de rotina.',
  };
}

// Exporta o mapa de notas clínicas para uso no card de exibição
export { CONDITION_NOTES };
