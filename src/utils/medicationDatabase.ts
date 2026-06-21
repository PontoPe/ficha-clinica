import { toEnglish } from '../services/rxnav';
import { ANVISA_BRANDS } from '../data/anvisa-brands';

export interface MedInfo {
  salt: string;      // Princípio ativo / sal farmacêutico
  fn: string;        // Função clínica (classe terapêutica)
  care: string;      // Cuidados para o dentista
}

// ── Banco de dados ────────────────────────────────────────────────────────────
// Chave = nome inglês lowercase (após conversão pelo PT_EN do rxnav.ts)
const DB: Record<string, MedInfo> = {

  // ── Anti-hipertensivos — BRA / SRAA ─────────────────────────────────────────
  'losartan': {
    salt: 'Losartana potássica',
    fn: 'Anti-hipertensivo — BRA (bloqueador de receptor de angiotensina II)',
    care: 'AINEs (ibuprofeno, diclofenaco) reduzem o efeito anti-hipertensivo e aumentam risco de lesão renal aguda. Preferir paracetamol ou dipirona para analgesia.',
  },
  'valsartan': {
    salt: 'Valsartana',
    fn: 'Anti-hipertensivo — BRA',
    care: 'AINEs reduzem efeito anti-hipertensivo e aumentam risco renal. Preferir paracetamol.',
  },
  'telmisartan': {
    salt: 'Telmisartana',
    fn: 'Anti-hipertensivo — BRA',
    care: 'AINEs reduzem efeito anti-hipertensivo. Preferir paracetamol.',
  },

  // ── Anti-hipertensivos — IECA ────────────────────────────────────────────────
  'enalapril': {
    salt: 'Enalapril maleato',
    fn: 'Anti-hipertensivo — IECA (inibidor da enzima conversora de angiotensina)',
    care: 'Tosse seca é efeito colateral comum — não confundir com problema respiratório. AINEs reduzem efeito. Hipotensão postural possível.',
  },
  'captopril': {
    salt: 'Captopril',
    fn: 'Anti-hipertensivo — IECA',
    care: 'Tosse seca frequente; úlceras orais aftosas (raro). AINEs reduzem efeito. Hipotensão postural.',
  },
  'lisinopril': {
    salt: 'Lisinopril',
    fn: 'Anti-hipertensivo — IECA',
    care: 'AINEs reduzem efeito. Angioedema raro mas potencialmente grave. Tosse seca possível.',
  },
  'ramipril': {
    salt: 'Ramipril',
    fn: 'Anti-hipertensivo — IECA',
    care: 'AINEs reduzem efeito. Tosse seca possível. Hipotensão postural.',
  },

  // ── Anti-hipertensivos — bloqueadores de canal de cálcio ────────────────────
  'amlodipine': {
    salt: 'Anlodipino besilato',
    fn: 'Anti-hipertensivo — bloqueador de canal de cálcio (BCC di-hidropiridínico)',
    care: 'Hiperplasia gengival possível (menos frequente que nifedipino). Hipotensão postural: reclinar o paciente gradualmente.',
  },
  'nifedipine': {
    salt: 'Nifedipino',
    fn: 'Anti-hipertensivo — BCC di-hidropiridínico',
    care: 'Hiperplasia gengival fibrótica em 10–30% dos pacientes. Higiene oral rigorosa obrigatória. Monitoramento periodontal semestral. Pode necessitar gengivectomia.',
  },

  // ── Beta-bloqueadores ────────────────────────────────────────────────────────
  'atenolol': {
    salt: 'Atenolol',
    fn: 'Anti-hipertensivo / antiarrítmico — beta-bloqueador β1-seletivo',
    care: 'Epinefrina: limitar a 2 tubetes 1:100.000. Bradicardia e hipotensão postural possíveis. Broncoespasmo raro (seletivo β1).',
  },
  'propranolol': {
    salt: 'Propranolol cloridrato',
    fn: 'Anti-hipertensivo / antiarrítmico — beta-bloqueador não-seletivo (β1 + β2)',
    care: 'Contraindicação relativa à epinefrina: risco de hipertensão paradoxal (bloqueio β2 + ação α da epinefrina). Usar anestésico sem vasoconstritor ou com felipressina.',
  },
  'metoprolol': {
    salt: 'Metoprolol succinato / tartarato',
    fn: 'Anti-hipertensivo / antiarrítmico — beta-bloqueador β1-seletivo',
    care: 'Epinefrina: limitar a 2 tubetes 1:100.000. Hipotensão postural. Broncoespasmo improvável (seletivo β1).',
  },
  'carvedilol': {
    salt: 'Carvedilol',
    fn: 'Insuficiência cardíaca / anti-hipertensivo — beta-bloqueador não-seletivo (β1+β2+α1)',
    care: 'Epinefrina: cautela elevada — bloqueio β não-seletivo + bloqueio α. Preferir anestésico sem vasoconstritor. Hipotensão postural marcada.',
  },
  'bisoprolol': {
    salt: 'Bisoprolol fumarato',
    fn: 'Anti-hipertensivo / insuf. cardíaca — beta-bloqueador β1-seletivo',
    care: 'Epinefrina: limitar a 2 tubetes 1:100.000. Hipotensão postural.',
  },

  // ── Diuréticos ───────────────────────────────────────────────────────────────
  'hydrochlorothiazide': {
    salt: 'Hidroclorotiazida',
    fn: 'Anti-hipertensivo / diurético tiazídico',
    care: 'Xerostomia frequente. Hipotensão postural: reclinar gradualmente. AINEs reduzem efeito diurético.',
  },
  'furosemide': {
    salt: 'Furosemida',
    fn: 'Diurético de alça (insuf. cardíaca / edema)',
    care: 'Hipotensão postural marcada. AINEs reduzem diurese e podem causar retenção hídrica. Xerostomia possível.',
  },
  'spironolactone': {
    salt: 'Espironolactona',
    fn: 'Diurético poupador de potássio / antialdosterona (insuf. cardíaca / hipertensão)',
    care: 'AINEs reduzem efeito diurético. Hipotensão postural. Ginecomastia possível (efeito colateral sistêmico).',
  },

  // ── Anticoagulantes ──────────────────────────────────────────────────────────
  'warfarin': {
    salt: 'Varfarina sódica',
    fn: 'Anticoagulante oral — antagonista da vitamina K (AVK)',
    care: 'ALTO RISCO de sangramento. Verificar INR recente (seguro ≤ 3,5). Metronidazol e amoxicilina ELEVAM o INR. Não suspender sem avaliação hematológica/cardiológica. Hemostasia local reforçada obrigatória.',
  },
  'rivaroxaban': {
    salt: 'Rivaroxabana',
    fn: 'Anticoagulante oral direto (DOAC) — inibidor do fator Xa',
    care: 'Risco de sangramento significativo. Não suspender sem avaliação médica. Sem antídoto universal disponível no Brasil. Hemostasia local rigorosa.',
  },
  'apixaban': {
    salt: 'Apixabana',
    fn: 'Anticoagulante oral direto (DOAC) — inibidor do fator Xa',
    care: 'Risco de sangramento. Não suspender sem avaliação médica. Andexanet alfa (antídoto) de acesso limitado. Hemostasia local cuidadosa.',
  },
  'dabigatran': {
    salt: 'Dabigatrana etexilato',
    fn: 'Anticoagulante oral direto (DOAC) — inibidor direto da trombina',
    care: 'Risco de sangramento. Não suspender sem avaliação médica. Idarucizumabe disponível como antídoto. Hemostasia local rigorosa.',
  },

  // ── Antiagregantes plaquetários ──────────────────────────────────────────────
  'aspirin': {
    salt: 'Ácido acetilsalicílico (AAS)',
    fn: 'Antiagregante plaquetário / anti-inflamatório (em dose baixa: antitrombótico)',
    care: 'NÃO suspender sem autorização cardiológica — risco de trombose coronária. Hemostasia local reforçada (sutura, esponja hemostática). Sangramento de mucosa aumentado.',
  },
  'clopidogrel': {
    salt: 'Clopidogrel bissulfato',
    fn: 'Antiagregante plaquetário — inibidor de receptor P2Y12',
    care: 'NÃO suspender sem autorização cardiológica. Hemostasia local reforçada. Omeprazol e esomeprazol reduzem efeito antiagregante (interação CYP2C19) — evitar combinação.',
  },

  // ── Estatinas / dislipidemia ─────────────────────────────────────────────────
  'atorvastatin': {
    salt: 'Atorvastatina cálcica',
    fn: 'Hipolipemiante — inibidor da HMG-CoA redutase (estatina)',
    care: 'Claritromicina e eritromicina inibem metabolismo (risco de miopatia). Preferir azitromicina se antibiótico necessário. Baixo impacto odontológico direto.',
  },
  'simvastatin': {
    salt: 'Sinvastatina',
    fn: 'Hipolipemiante — estatina',
    care: 'Claritromicina aumenta nível sérico (risco de miopatia grave). Preferir azitromicina. Baixo impacto odontológico direto.',
  },
  'rosuvastatin': {
    salt: 'Rosuvastatina cálcica',
    fn: 'Hipolipemiante — estatina',
    care: 'Menor interação com antibióticos. Baixo impacto odontológico direto.',
  },

  // ── Antidiabéticos ───────────────────────────────────────────────────────────
  'metformin': {
    salt: 'Metformina cloridrato',
    fn: 'Antidiabético oral — biguanida (reduz produção hepática de glicose)',
    care: 'Cicatrização mais lenta. Risco de infecção aumentado. Agendar pela manhã após refeição. Infecções dentárias podem descompensar a glicemia.',
  },
  'glyburide': {
    salt: 'Glibenclamida',
    fn: 'Antidiabético oral — sulfonilureia (estimula secreção de insulina)',
    care: 'Risco de hipoglicemia em jejum prolongado. Agendar pela manhã após refeição. Ter fonte de glicose disponível. Cicatrização comprometida.',
  },
  'gliclazide': {
    salt: 'Gliclazida',
    fn: 'Antidiabético oral — sulfonilureia',
    care: 'Risco de hipoglicemia. Agendar pela manhã após refeição. Cicatrização mais lenta em diabéticos descompensados.',
  },
  'insulin': {
    salt: 'Insulina (humana / análogos)',
    fn: 'Antidiabético injetável — hormônio hipoglicemiante',
    care: 'Risco de hipoglicemia (especialmente em jejum). Agendar pela manhã após refeição. Ter glicose disponível. Cicatrização comprometida em descompensação.',
  },
  'sitagliptin': {
    salt: 'Sitagliptina fosfato',
    fn: 'Antidiabético oral — inibidor de DPP-4',
    care: 'Menor risco de hipoglicemia. Infecções nasofaríngeas e urinárias mais frequentes. Cicatrização pode ser mais lenta em diabéticos descompensados.',
  },
  'empagliflozin': {
    salt: 'Empagliflozina',
    fn: 'Antidiabético oral — inibidor de SGLT-2',
    care: 'Maior risco de candidíase oral e genital. Menor risco de hipoglicemia. Cicatrização mais lenta em descompensação.',
  },

  // ── Hormônios tireoidianos ───────────────────────────────────────────────────
  'levothyroxine': {
    salt: 'Levotiroxina sódica (T4)',
    fn: 'Reposição hormonal — hormônio tireoidiano sintético',
    care: 'Hipertireoidismo não controlado potencializa efeito cardiovascular da epinefrina (taquicardia, hipertensão). Verificar controle tireoidiano. Hipotireoidismo aumenta sensibilidade a sedativos e depressores do SNC.',
  },
  'propylthiouracil': {
    salt: 'Propiltiouracil (PTU)',
    fn: 'Antitireoidiano (hipertireoidismo)',
    care: 'Agranulocitose possível (raro mas grave) — verificar hemograma antes de procedimentos. Xerostomia pode ocorrer.',
  },

  // ── Gástrico / IBP ───────────────────────────────────────────────────────────
  'omeprazole': {
    salt: 'Omeprazol (sódico / magnésico)',
    fn: 'Inibidor de bomba de prótons (IBP) — antiúlcera / DRGE',
    care: 'Inibe CYP2C19: reduz efeito do clopidogrel. Xerostomia e candidíase oral possíveis com uso prolongado. Deficiência de magnésio crônica (raro).',
  },
  'esomeprazole': {
    salt: 'Esomeprazol magnésico',
    fn: 'IBP — antiúlcera / DRGE',
    care: 'Mesmo que omeprazol: reduz efeito do clopidogrel (evitar associação). Xerostomia e candidíase oral possíveis.',
  },
  'pantoprazole': {
    salt: 'Pantoprazol sódico',
    fn: 'IBP — antiúlcera / DRGE',
    care: 'Menor interação com clopidogrel que omeprazol/esomeprazol — preferir nessa combinação. Xerostomia leve possível.',
  },
  'ranitidine': {
    salt: 'Ranitidina cloridrato',
    fn: 'Antagonista H2 — antiúlcera (retirado do mercado em muitos países)',
    care: 'Uso limitado atualmente (contaminação NDMA). Xerostomia possível.',
  },

  // ── Antidepressivos — ISRS ───────────────────────────────────────────────────
  'fluoxetine': {
    salt: 'Fluoxetina cloridrato',
    fn: 'Antidepressivo — ISRS (inibidor seletivo da recaptação de serotonina)',
    care: 'AINEs + ISRS aumentam risco de sangramento (inibição plaquetária sinérgica). Xerostomia frequente. Bruxismo induzido por ISRS possível. Paciente pode necessitar de dose anestésica maior.',
  },
  'sertraline': {
    salt: 'Sertralina cloridrato',
    fn: 'Antidepressivo — ISRS',
    care: 'AINEs aumentam risco de sangramento. Xerostomia frequente. Bruxismo induzido possível. Hipotensão postural leve.',
  },
  'escitalopram': {
    salt: 'Escitalopram oxalato',
    fn: 'Antidepressivo — ISRS',
    care: 'AINEs aumentam risco de sangramento. Xerostomia. Bruxismo induzido possível. Prolongamento QT (atenção com azitromicina).',
  },
  'citalopram': {
    salt: 'Citalopram hidrobrometo',
    fn: 'Antidepressivo — ISRS',
    care: 'AINEs aumentam sangramento. Xerostomia. Bruxismo possível. Prolongamento QT (cuidado com azitromicina / claritromicina).',
  },
  'paroxetine': {
    salt: 'Paroxetina cloridrato',
    fn: 'Antidepressivo — ISRS',
    care: 'AINEs: sangramento aumentado. Xerostomia marcada. Bruxismo. Náuseas e descontinuação abrupta: síndrome de retirada.',
  },

  // ── Antidepressivos — IRSN ───────────────────────────────────────────────────
  'venlafaxine': {
    salt: 'Venlafaxina cloridrato',
    fn: 'Antidepressivo — IRSN (inibidor da recaptação de serotonina e noradrenalina)',
    care: 'AINEs: sangramento aumentado. Xerostomia intensa. Bruxismo. Pode elevar pressão arterial (monitorar). Síndrome de retirada intensa se interrupção abrupta.',
  },
  'duloxetine': {
    salt: 'Duloxetina cloridrato',
    fn: 'Antidepressivo / dor neuropática — IRSN',
    care: 'AINEs: sangramento aumentado. Xerostomia frequente. Bruxismo. Náuseas. Monitorar PA.',
  },

  // ── Antidepressivos — tricíclicos ────────────────────────────────────────────
  'amitriptyline': {
    salt: 'Amitriptilina cloridrato',
    fn: 'Antidepressivo / dor crônica — antidepressivo tricíclico (ADT)',
    care: 'Potencializa efeitos cardiovasculares da epinefrina (taquicardia, hipertensão): LIMITAR a 2 tubetes 1:100.000. Xerostomia intensa — risco de cárie acelerada. Hipotensão postural marcada: reclinar gradualmente.',
  },
  'nortriptyline': {
    salt: 'Nortriptilina cloridrato',
    fn: 'Antidepressivo / dor neuropática — ADT',
    care: 'Potencializa epinefrina: limitar a 2 tubetes 1:100.000. Xerostomia intensa. Hipotensão postural. Sedação.',
  },
  'clomipramine': {
    salt: 'Clomipramina cloridrato',
    fn: 'Antidepressivo / TOC — ADT',
    care: 'Potencializa epinefrina: limitar a 2 tubetes 1:100.000. Xerostomia intensa. Hipotensão postural. Bruxismo possível.',
  },

  // ── Ansiolíticos / hipnóticos ────────────────────────────────────────────────
  'clonazepam': {
    salt: 'Clonazepam',
    fn: 'Anticonvulsivante / ansiolítico — benzodiazepínico',
    care: 'Potencializa sedativos. Não associar a óxido nitroso sem controle. Dependência física: não interromper abruptamente. Sedação residual: avaliar aptidão para dirigir após atendimento.',
  },
  'alprazolam': {
    salt: 'Alprazolam',
    fn: 'Ansiolítico — benzodiazepínico',
    care: 'Sedação aumentada com anestésicos/sedativos. Dependência física. Não associar a óxido nitroso sem controle. Xerostomia possível.',
  },
  'diazepam': {
    salt: 'Diazepam',
    fn: 'Ansiolítico / anticonvulsivante — benzodiazepínico',
    care: 'Sedação marcada: cuidado com sedação consciente. Dependência física. Meia-vida longa: sedação residual.',
  },
  'zolpidem': {
    salt: 'Zolpidem tartarato',
    fn: 'Hipnótico não-benzodiazepínico',
    care: 'Sedação residual pela manhã. Cautela com sedação consciente. Amnésia anterógrada possível. Dependência.',
  },

  // ── Antipsicóticos ───────────────────────────────────────────────────────────
  'risperidone': {
    salt: 'Risperidona',
    fn: 'Antipsicótico atípico — antagonista D2/5-HT2',
    care: 'Xerostomia frequente (risco de cárie). Hipotensão postural: reclinar gradualmente. Bruxismo possível. Disfagia. Acatisia pode dificultar cooperação.',
  },
  'olanzapine': {
    salt: 'Olanzapina',
    fn: 'Antipsicótico atípico',
    care: 'Xerostomia (paradoxalmente: hipersalivação também possível). Hipotensão postural. Síndrome metabólica (diabete induzido). Bruxismo.',
  },
  'quetiapine': {
    salt: 'Quetiapina fumarato',
    fn: 'Antipsicótico atípico / estabilizador de humor',
    care: 'Xerostomia intensa — risco aumentado de cárie. Hipotensão postural marcada. Bruxismo. Síndrome metabólica.',
  },

  // ── Anticonvulsivantes / estabilizadores ─────────────────────────────────────
  'phenytoin': {
    salt: 'Fenitoína sódica',
    fn: 'Anticonvulsivante — hidantoína',
    care: 'Hiperplasia gengival fibrótica em 30–50% dos pacientes. Higiene oral rigorosa obrigatória. Monitoramento periodontal semestral. Pode necessitar gengivectomia cirúrgica.',
  },
  'carbamazepine': {
    salt: 'Carbamazepina',
    fn: 'Anticonvulsivante / neuralgia do trigêmeo / estabilizador de humor',
    care: 'Induz CYP3A4 (reduz nível de corticoides, antifúngicos azólicos). Xerostomia. Anemia aplástica rara — verificar hemograma se uso prolongado. Interações medicamentosas múltiplas.',
  },
  'valproic acid': {
    salt: 'Ácido valpróico / Valproato de sódio',
    fn: 'Anticonvulsivante / estabilizador de humor',
    care: 'Inibição plaquetária e trombocitopenia possíveis: verificar hemograma antes de cirurgias. Hepatotoxicidade (atenção a antibióticos hepatotóxicos). AINEs aumentam sangramento.',
  },
  'lithium': {
    salt: 'Carbonato / citrato de lítio',
    fn: 'Estabilizador de humor — antimaníaco',
    care: 'Índice terapêutico estreito. AINEs reduzem excreção renal → toxicidade por lítio: preferir paracetamol. Metronidazol também eleva lítio sérico. Xerostomia e aumento de peso (risco cárie).',
  },
  'lamotrigine': {
    salt: 'Lamotrigina',
    fn: 'Anticonvulsivante / estabilizador de humor',
    care: 'Reações mucocutâneas graves possíveis (Síndrome de Stevens-Johnson) — atenção a lesões em mucosa oral. Não interromper abruptamente. Baixo impacto odontológico direto.',
  },

  // ── Corticoides sistêmicos ───────────────────────────────────────────────────
  'prednisone': {
    salt: 'Prednisona',
    fn: 'Corticosteroide sistêmico — anti-inflamatório / imunossupressor',
    care: 'Uso crônico ≥ 7,5 mg/dia: supressão adrenal — avaliar cobertura para crise adrenal em procedimentos de maior estresse. Cicatrização comprometida. Risco infeccioso aumentado. Candidíase oral possível.',
  },
  'prednisolone': {
    salt: 'Prednisolona',
    fn: 'Corticosteroide sistêmico',
    care: 'Igual à prednisona: cicatrização comprometida, imunossupressão, candidíase oral, avaliação de crise adrenal em uso crônico.',
  },
  'dexamethasone': {
    salt: 'Dexametasona',
    fn: 'Corticosteroide sistêmico potente (25× mais potente que cortisol)',
    care: 'Supressão adrenal mesmo em doses baixas com uso prolongado. Cicatrização comprometida. Maior risco infeccioso. Candidíase oral. Osteoporose com uso crônico.',
  },
  'betamethasone': {
    salt: 'Betametasona',
    fn: 'Corticosteroide sistêmico potente',
    care: 'Igual à dexametasona: supressão adrenal, cicatrização comprometida, risco infeccioso, candidíase oral.',
  },
  'methylprednisolone': {
    salt: 'Metilprednisolona',
    fn: 'Corticosteroide sistêmico',
    care: 'Supressão adrenal em uso crônico. Cicatrização comprometida. Risco infeccioso. Candidíase oral possível.',
  },

  // ── Imunossupressores ────────────────────────────────────────────────────────
  'methotrexate': {
    salt: 'Metotrexato',
    fn: 'Antimetabólito — DMARD (artrite reumatoide) / quimioterápico',
    care: 'Mucosite oral frequente. Ulcerações aftosas. Mielossupressão: verificar hemograma (neutrófilos/plaquetas) antes de procedimentos invasivos. Cicatrização comprometida. Hepatotóxico: atenção a azólicos e AINEs.',
  },
  'cyclosporine': {
    salt: 'Ciclosporina',
    fn: 'Imunossupressor — inibidor de calcineurina (transplante / autoimune)',
    care: 'Hiperplasia gengival em 25–30% dos pacientes (controle de placa rigoroso obrigatório). Candidíase oral. Cicatrização comprometida. Nefrotóxico — atenção a antibióticos e AINEs nefrotóxicos.',
  },
  'tacrolimus': {
    salt: 'Tacrolimus',
    fn: 'Imunossupressor — inibidor de calcineurina (transplante)',
    care: 'Ulcerações orais possíveis. Cicatrização comprometida. Menor hiperplasia gengival que ciclosporina. Candidíase oral. Verificar hemograma antes de cirurgias.',
  },
  'azathioprine': {
    salt: 'Azatioprina',
    fn: 'Imunossupressor — antimetabólito (transplante / autoimune)',
    care: 'Mielossupressão: verificar hemograma. Cicatrização comprometida. Maior susceptibilidade a infecções. Ulcerações orais possíveis.',
  },

  // ── Bisfosfonatos ────────────────────────────────────────────────────────────
  'alendronate': {
    salt: 'Alendronato sódico',
    fn: 'Bisfosfonato oral — antirreabsortivo ósseo (osteoporose)',
    care: 'Risco de Osteonecrose de Mandíbula Relacionada a Medicamento (MRONJ) em procedimentos invasivos. Avaliar custo-benefício para extrações e implantes. Considerar encaminhamento para buco-maxilo. Úlceras esofágicas se ingerido sem água suficiente.',
  },
  'risedronate': {
    salt: 'Risedronato sódico',
    fn: 'Bisfosfonato oral — antirreabsortivo (osteoporose)',
    care: 'Risco de MRONJ em procedimentos invasivos (menor que bisfosfonatos IV). Avaliar para extrações e implantes. Manter higiene oral rigorosa.',
  },
  'ibandronate': {
    salt: 'Ibandronato sódico',
    fn: 'Bisfosfonato oral / IV (osteoporose)',
    care: 'Risco de MRONJ. Procedimentos invasivos requerem avaliação cuidadosa. Encaminhar para buco-maxilo em casos complexos.',
  },
  'zoledronic acid': {
    salt: 'Ácido zolendrónico',
    fn: 'Bisfosfonato intravenoso (osteoporose severa / oncológico)',
    care: 'ALTO RISCO de MRONJ — muito superior aos bisfosfonatos orais. Encaminhar para bucomaxilofacial ANTES de qualquer procedimento invasivo. Implantes contraindicados na maioria dos casos.',
  },

  // ── Anti-inflamatórios / analgésicos (uso pelo paciente) ────────────────────
  'ibuprofen': {
    salt: 'Ibuprofeno',
    fn: 'AINE — anti-inflamatório, analgésico, antipirético',
    care: 'AINEs reduzem efeito anti-hipertensivo. Interação com anticoagulantes (↑sangramento). Risco renal com IECA/BRA. Evitar em pacientes com úlcera ativa.',
  },
  'diclofenac': {
    salt: 'Diclofenaco potássico / sódico',
    fn: 'AINE — anti-inflamatório, analgésico',
    care: 'Maior risco cardiovascular entre os AINEs. Reduz efeito anti-hipertensivo. Interação com anticoagulantes. Risco renal com IECA/BRA/diuréticos.',
  },
  'naproxen': {
    salt: 'Naproxeno / naproxeno sódico',
    fn: 'AINE — anti-inflamatório, analgésico, antipirético',
    care: 'Meia-vida longa (12h). Reduz efeito anti-hipertensivo. Interação com anticoagulantes. Risco renal com IECA/BRA.',
  },
  'nimesulide': {
    salt: 'Nimesulida',
    fn: 'AINE inibidor preferencial de COX-2',
    care: 'Hepatotoxicidade potencial — usar com cautela em hepatopatas. Potencializa varfarina. Não usar em menores de 12 anos.',
  },
  'acetaminophen': {
    salt: 'Paracetamol (acetaminofeno)',
    fn: 'Analgésico / antipirético',
    care: 'Hepatotóxico em doses elevadas ou com álcool. Analgésico de escolha na maioria dos pacientes em anticoagulação ou com insuficiência renal. Dose máxima adulto: 4 g/dia.',
  },
  'metamizole': {
    salt: 'Dipirona sódica (metamizol)',
    fn: 'Analgésico / antipirético / espasmolítico',
    care: 'Agranulocitose (raro mas grave — 1:1.000.000). Hipotensão IV. Analgésico alternativo para pacientes que usam anti-hipertensivos (não reduz efeito). Verificar alergia.',
  },

  // ── Antibióticos (paciente em uso) ──────────────────────────────────────────
  'amoxicillin': {
    salt: 'Amoxicilina tri-hidratada',
    fn: 'Antibiótico — aminopenicilina (beta-lactâmico)',
    care: 'Pode elevar INR da varfarina. Verificar alergia à penicilina. Candidíase oral pós-uso (orientar probióticos). Diarreia por C. difficile (raro).',
  },
  'amoxicillin clavulanate': {
    salt: 'Amoxicilina + clavulanato de potássio',
    fn: 'Antibiótico — aminopenicilina + inibidor de beta-lactamase',
    care: 'Pode elevar INR da varfarina. Verificar alergia. Candidíase oral pós-uso. Mais distúrbios GI que amoxicilina simples.',
  },
  'azithromycin': {
    salt: 'Azitromicina di-hidratada',
    fn: 'Antibiótico — macrolídeo',
    care: 'Prolongamento de QT: cautela com escitalopram, citalopram e antipsicóticos. Menor interação com estatinas e ciclosporina que claritromicina. Pode elevar varfarina.',
  },
  'clarithromycin': {
    salt: 'Claritromicina',
    fn: 'Antibiótico — macrolídeo',
    care: 'Potente inibidor de CYP3A4: aumenta nível de sinvastatina (risco de miopatia grave), ciclosporina, tacrolimus, varfarina. Prolongamento de QT. Preferir azitromicina em pacientes polimedicados.',
  },
  'clindamycin': {
    salt: 'Clindamicina cloridrato',
    fn: 'Antibiótico — lincosamida',
    care: 'Risco de colite pseudomembranosa por C. difficile (diarreia intensa: orientar paciente). Alternativa útil em alérgicos à penicilina.',
  },
  'metronidazole': {
    salt: 'Metronidazol',
    fn: 'Antibiótico imidazólico / antiprotozoário / anaerobicida',
    care: 'Efeito dissulfiram com álcool: orientar abstinência 48h após último comprimido. Eleva INR da varfarina (interação relevante). Aumenta nível sérico do lítio. Náuseas frequentes.',
  },

  // ── Cardíaco / antiarrítmico ─────────────────────────────────────────────────
  'digoxin': {
    salt: 'Digoxina',
    fn: 'Glicosídeo cardíaco — antiarrítmico / insuficiência cardíaca',
    care: 'Índice terapêutico estreitíssimo. Eritromicina e claritromicina aumentam nível sérico de digoxina (toxicidade). Preferir azitromicina. Hipocalemia (furosemida) potencializa toxicidade.',
  },

  // ── Outros comuns ────────────────────────────────────────────────────────────
  'ezetimibe': {
    salt: 'Ezetimiba',
    fn: 'Hipolipemiante — inibidor da absorção de colesterol',
    care: 'Baixo impacto odontológico. Combinado com estatinas: atenção à miopatia.',
  },
  'allopurinol': {
    salt: 'Alopurinol',
    fn: 'Antigotoso — inibidor da xantina oxidase',
    care: 'Erupções cutâneas e reações de hipersensibilidade: atenção a lesões em mucosa oral. Ampicilina/amoxicilina aumentam risco de erupção com alopurinol.',
  },
};

// ── Lookup com fallback para palavras compostas ───────────────────────────────
function lookupInfo(englishName: string): MedInfo | null {
  if (DB[englishName]) return DB[englishName];
  // Tenta a primeira palavra ("amoxicillin clavulanate" → "amoxicillin")
  const first = englishName.split(' ')[0];
  return (first && DB[first]) ? DB[first] : null;
}

// ── PT_EN keys (para diferenciar genérico PT de marca comercial) ─────────────
// Importamos via dynamic check: se o key está no PT_EN, é nome genérico PT.
// Como PT_EN é privado em rxnav.ts, usamos a heurística: toEnglish retorna
// algo diferente do key original → houve conversão (pode ser PT_EN ou ANVISA).
// Para saber se foi marca ANVISA, checamos diretamente ANVISA_BRANDS.

// ── API pública ───────────────────────────────────────────────────────────────
export interface MedEntry {
  original: string;        // Texto original digitado pelo paciente (com dosagem)
  info: MedInfo | null;
  /** Nome genérico (INN) quando o original era uma marca comercial ANVISA */
  resolvedBrand?: string;
}

export function getMedicationEntries(text: string): MedEntry[] {
  return text
    .split(/[,;\n]+/)
    .map(raw => raw.trim())
    .filter(s => s.length > 1)
    .map(original => {
      // Nome limpo para lookup (remove dosagem e posologia)
      const cleaned = original
        .replace(/\b\d+[\.,]?\d*\s*(mg|mcg|ml|g|ui|u\.i|µg|cp|cápsulas?|comprimidos?|gotas?|%)\b.*/gi, '')
        .replace(/\b(1x|2x|3x|uma\s+vez|duas\s+vezes|\d+\s*\/\s*dia|ao\s+dia|diário|manhã|noite|em\s+jejum)\b.*/gi, '')
        .replace(/\(.*?\)/g, '')
        .trim();

      const key = cleaned.toLowerCase();
      const english = toEnglish(key);
      // Verifica se a resolução ocorreu via dicionário de marcas ANVISA
      const resolvedBrand = ANVISA_BRANDS[key];
      return { original, info: lookupInfo(english), resolvedBrand };
    });
}
