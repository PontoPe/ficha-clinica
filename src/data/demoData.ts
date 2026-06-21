import { FormData } from '../types/form';

export const demoFormData: FormData = {
  identification: {
    fullName: 'Ana Beatriz Ferreira',
    birthDate: '1985-07-22',
    weight: '68',
    height: '165',
    phone: '(11) 98765-4321',
    email: 'anabeatriz@email.com',
    profession: 'Professora',
    preferredContact: 'whatsapp',
  },
  mainComplaint: {
    motivation: 'Dor ao mastigar do lado esquerdo e insatisfação com a aparência dos dentes da frente',
    duration: '1-4-semanas',
    hasPain: true,
    hasAestheticConcern: true,
    hasMasticationDifficulty: true,
    expectations: 'Resolver a dor e entender o que pode ser feito para melhorar o meu sorriso',
  },
  generalHealth: {
    // Cardiovascular
    heartDisease: false, congestiveHeart: false, heartAttack: false, anginaPectoris: false,
    hypertension: true, heartMurmur: false, mitralValveProlapse: false, rheumaticFever: false,
    congenitalHeartDefect: false, artificialHeartValve: false, arrhythmia: false, pacemaker: false,
    heartSurgery: false, stroke: false, aneurysm: false,
    // Hematológico
    anemia: false, hemophilia: false, prolongedBleeding: false, leukemia: false, bloodTransfusion: false,
    // Neural
    epilepsy: false, fainting: false, severeHeadaches: false, glaucoma: false, psychiatricTreatment: false,
    // Gastrointestinal
    stomachUlcer: true, gastritis: false, reflux: false, hepatitis: false, liverDisease: false, cirrhosis: false,
    // Respiratório
    allergicRhinitis: true, asthma: false, tuberculosis: false, breathingDifficulty: false, chronicCough: false, oralBreather: false,
    // Dermatológico
    latexAllergy: false, jointProblems: false, artificialJoints: false, herpes: false,
    // Endócrinas
    diabetes: false, thyroidProblem: true,
    // Urinário/DST
    hivPositive: false, std: false, kidneyProblem: false,
    // Outras
    smoker: false, alcoholUse: false, drugDependency: false, tumorOrCancer: false,
    oncologicalTreatment: false, radiotherapy: false, chemotherapy: false, osteoporosis: false,
    // Perguntas específicas
    underMedicalCare: true,
    cortisoneLast12Months: false,
    reactionToAnesthesia: false,
    anesthesiaDetails: '',
    priorSurgery: true,
    surgeryDetails: 'Apendicectomia em 2018, sem complicações',
    everHospitalized: true,
    lastHospitalizationDate: '',
    chestPainOnExertion: false,
    ankleSwelling: false,
    sleepWithMultiplePillows: false,
    intentionalWeightLoss: false,
    pregnant: false,
    observations: 'Hipotireoidismo diagnosticado há 3 anos, em acompanhamento com endocrinologista.',
  },
  medications: {
    takesMedications: true,
    medicationsList: 'Losartana 50mg (hipertensão), Levotiroxina 75mcg (hipotireoidismo)',
    hasAllergies: true,
    allergiesList: 'Dipirona',
  },
  dentalHistory: {
    lastVisit: 'mais-de-1-ano',
    hasImplants: false,
    hasCrownsOrVeneers: false,
    hasPeriodontalTreatment: false,
    hasOrthodontics: true,
    hadBadExperience: true,
    badExperienceDescription: 'Extração muito dolorosa há alguns anos, desde então tenho medo de dentista',
  },
  oralSymptoms: {
    gumBleeding: true, sensitivity: true, painWhenChewing: true, breakingTeeth: false,
    bruxism: true, tmjPain: false, badBreath: true, toothMobility: false, missingTeeth: false,
  },
  aesthetics: {
    satisfiedWithSmile: false,
    wantsToImprove: ['cor', 'alinhamento'],
    mainConcern: 'Dentes levemente amarelados e um pouco desalinhados na frente',
    priorityLevel: 'medium',
  },
  carePreferences: {
    prefersDetailedExplanations: 'detailed',
    fearsTreatment: true,
    mainConcerns: ['dor', 'custo'],
    prefersTreatmentPlan: 'staged',
  },
  consent: { agreed: true },
};
