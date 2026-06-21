export type ContactChannel = 'whatsapp' | 'email' | 'phone' | 'sms' | '';
export type PriorityLevel = 'low' | 'medium' | 'high' | '';
export type ExplanationPreference = 'detailed' | 'objective' | '';
export type TreatmentPlanPreference = 'complete' | 'staged' | '';

export interface Identification {
  fullName: string;
  birthDate: string;
  weight: string;  // kg
  height: string;  // cm
  phone: string;
  email: string;
  profession: string;
  preferredContact: ContactChannel;
}

export interface MainComplaint {
  motivation: string;
  duration: string;
  hasPain: boolean | null;
  hasAestheticConcern: boolean | null;
  hasMasticationDifficulty: boolean | null;
  expectations: string;
}

// ── Histórico Médico (baseado na ficha Dr. Danilo Caldas) ──────────────────────
export interface GeneralHealth {
  // 1. Cardiovascular
  heartDisease: boolean;
  congestiveHeart: boolean;
  heartAttack: boolean;
  anginaPectoris: boolean;
  hypertension: boolean;
  heartMurmur: boolean;
  mitralValveProlapse: boolean;
  rheumaticFever: boolean;
  congenitalHeartDefect: boolean;
  artificialHeartValve: boolean;
  arrhythmia: boolean;
  pacemaker: boolean;
  heartSurgery: boolean;
  stroke: boolean;
  aneurysm: boolean;

  // 2. Hematológico
  anemia: boolean;
  hemophilia: boolean;
  prolongedBleeding: boolean;
  leukemia: boolean;
  bloodTransfusion: boolean;

  // 3. Neural e Sensorial
  epilepsy: boolean;
  fainting: boolean;
  severeHeadaches: boolean;
  glaucoma: boolean;
  psychiatricTreatment: boolean;

  // 4. Gastrointestinal
  stomachUlcer: boolean;
  gastritis: boolean;
  reflux: boolean;
  hepatitis: boolean;
  liverDisease: boolean;
  cirrhosis: boolean;

  // 5. Respiratório
  allergicRhinitis: boolean;
  asthma: boolean;
  tuberculosis: boolean;
  breathingDifficulty: boolean;
  chronicCough: boolean;
  oralBreather: boolean;

  // 6. Dermatológico / Músculo-esqueletal
  latexAllergy: boolean;
  jointProblems: boolean;
  artificialJoints: boolean;
  herpes: boolean;

  // 7. Endócrinas
  diabetes: boolean;
  thyroidProblem: boolean;

  // 8. Urinário / DST
  hivPositive: boolean;
  std: boolean;
  kidneyProblem: boolean;

  // 9. Outras condições
  smoker: boolean;
  alcoholUse: boolean;
  drugDependency: boolean;
  tumorOrCancer: boolean;
  oncologicalTreatment: boolean;
  radiotherapy: boolean;
  chemotherapy: boolean;
  osteoporosis: boolean;

  // Perguntas específicas (Sim/Não) — pág. 4 da ficha original
  underMedicalCare: boolean | null;
  cortisoneLast12Months: boolean | null;
  reactionToAnesthesia: boolean | null;
  anesthesiaDetails: string;
  priorSurgery: boolean | null;
  surgeryDetails: string;
  everHospitalized: boolean | null;
  lastHospitalizationDate: string;
  chestPainOnExertion: boolean | null;
  ankleSwelling: boolean | null;
  sleepWithMultiplePillows: boolean | null;
  intentionalWeightLoss: boolean | null;
  pregnant: boolean | null;

  // Campo livre
  observations: string;
}

export interface Medications {
  takesMedications: boolean | null;
  medicationsList: string;
  hasAllergies: boolean | null;
  allergiesList: string;
}

export interface DentalHistory {
  lastVisit: string;
  hasImplants: boolean | null;
  hasCrownsOrVeneers: boolean | null;
  hasPeriodontalTreatment: boolean | null;
  hasOrthodontics: boolean | null;
  hadBadExperience: boolean | null;
  badExperienceDescription: string;
}

export interface OralSymptoms {
  gumBleeding: boolean;
  sensitivity: boolean;
  painWhenChewing: boolean;
  breakingTeeth: boolean;
  bruxism: boolean;
  tmjPain: boolean;
  badBreath: boolean;
  toothMobility: boolean;
  missingTeeth: boolean;
}

export interface Aesthetics {
  satisfiedWithSmile: boolean | null;
  wantsToImprove: string[];
  mainConcern: string;
  priorityLevel: PriorityLevel;
}

export interface CarePreferences {
  prefersDetailedExplanations: ExplanationPreference;
  fearsTreatment: boolean | null;
  mainConcerns: string[];
  prefersTreatmentPlan: TreatmentPlanPreference;
}

export interface Consent {
  agreed: boolean;
}

export interface FormData {
  identification: Identification;
  mainComplaint: MainComplaint;
  generalHealth: GeneralHealth;
  medications: Medications;
  dentalHistory: DentalHistory;
  oralSymptoms: OralSymptoms;
  aesthetics: Aesthetics;
  carePreferences: CarePreferences;
  consent: Consent;
}

export const initialFormData: FormData = {
  identification: {
    fullName: '', birthDate: '', weight: '', height: '', phone: '', email: '', profession: '', preferredContact: '',
  },
  mainComplaint: {
    motivation: '', duration: '', hasPain: null, hasAestheticConcern: null,
    hasMasticationDifficulty: null, expectations: '',
  },
  generalHealth: {
    // Cardiovascular
    heartDisease: false, congestiveHeart: false, heartAttack: false, anginaPectoris: false,
    hypertension: false, heartMurmur: false, mitralValveProlapse: false, rheumaticFever: false,
    congenitalHeartDefect: false, artificialHeartValve: false, arrhythmia: false, pacemaker: false,
    heartSurgery: false, stroke: false, aneurysm: false,
    // Hematológico
    anemia: false, hemophilia: false, prolongedBleeding: false, leukemia: false, bloodTransfusion: false,
    // Neural
    epilepsy: false, fainting: false, severeHeadaches: false, glaucoma: false, psychiatricTreatment: false,
    // Gastrointestinal
    stomachUlcer: false, gastritis: false, reflux: false, hepatitis: false, liverDisease: false, cirrhosis: false,
    // Respiratório
    allergicRhinitis: false, asthma: false, tuberculosis: false, breathingDifficulty: false, chronicCough: false, oralBreather: false,
    // Dermatológico
    latexAllergy: false, jointProblems: false, artificialJoints: false, herpes: false,
    // Endócrinas
    diabetes: false, thyroidProblem: false,
    // Urinário/DST
    hivPositive: false, std: false, kidneyProblem: false,
    // Outras
    smoker: false, alcoholUse: false, drugDependency: false, tumorOrCancer: false,
    oncologicalTreatment: false, radiotherapy: false, chemotherapy: false, osteoporosis: false,
    // Perguntas específicas
    underMedicalCare: null, cortisoneLast12Months: null, reactionToAnesthesia: null,
    anesthesiaDetails: '', priorSurgery: null, surgeryDetails: '', everHospitalized: null,
    lastHospitalizationDate: '',
    chestPainOnExertion: null, ankleSwelling: null, sleepWithMultiplePillows: null,
    intentionalWeightLoss: null, pregnant: null,
    // Campo livre
    observations: '',
  },
  medications: {
    takesMedications: null, medicationsList: '', hasAllergies: null, allergiesList: '',
  },
  dentalHistory: {
    lastVisit: '', hasImplants: null, hasCrownsOrVeneers: null,
    hasPeriodontalTreatment: null, hasOrthodontics: null, hadBadExperience: null,
    badExperienceDescription: '',
  },
  oralSymptoms: {
    gumBleeding: false, sensitivity: false, painWhenChewing: false, breakingTeeth: false,
    bruxism: false, tmjPain: false, badBreath: false, toothMobility: false, missingTeeth: false,
  },
  aesthetics: {
    satisfiedWithSmile: null, wantsToImprove: [], mainConcern: '', priorityLevel: '',
  },
  carePreferences: {
    prefersDetailedExplanations: '', fearsTreatment: null, mainConcerns: [], prefersTreatmentPlan: '',
  },
  consent: { agreed: false },
};
