export interface Asset {
  id: string;
  category: 'insurance' | 'medical' | 'bank' | 'investment' | 'loan' | 'property' | 'subscription';
  name: string;
  provider: string;
  value: number;
  valuation_amount?: number;
  currency_code?: string;
  policyNumber: string;
  expiryDate: string;
  nomineeName: string;
  status: 'active' | 'expired' | 'pending';
  notes?: string;
  
  // Custom fields
  accountType?: string;
  currentBalance?: number;
  estimatedPropertyValue?: number;
  ownerName?: string;
  diagnosis?: string;
  medicines?: string;
  monthlyCost?: number;
  autoRenewal?: string;
}

export interface Document {
  id: string;
  fileName: string;
  fileSize: string;
  fileSizeBytes?: number;
  fileUrl?: string;
  category: string;
  uploadedAt: string;
  storagePath?: string;
  status: 'analyzed' | 'processing' | 'failed';
  extractedData?: {
    provider?: string;
    nomineeName?: string;
    expiryDate?: string;
    policyNumber?: string;
    value?: number;
    currency_code?: string;
    summary?: string;
    diseases?: string[];
    diagnosisDates?: string[];
    doctorNames?: string[];
    hospitalNames?: string[];
    medications?: string[];
    allergies?: string[];
    bloodGroup?: string;
    healthInsuranceDetails?: string;
    documentType?: string;
    accountNumber?: string;
    nominee?: string;
    coverageAmount?: number;
    importantDates?: string;
    status?: string;

    // Custom fields
    accountType?: string;
    currentBalance?: number;
    estimatedPropertyValue?: number;
    ownerName?: string;
    diagnosis?: string;
    medicines?: string;
    monthlyCost?: number;
    autoRenewal?: string;

    // Legacy report fields
    risks?: string[];
    strengths?: string[];
    recommendations?: string[];
    guidance?: string[];
  };
}

export interface MedicalProfile {
  diseases: string[];
  diagnosisDates: string[];
  doctorNames: string[];
  hospitalNames: string[];
  medications: string[];
  allergies: string[];
  bloodGroup: string;
  healthInsuranceDetails: string;
}

export interface Contact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  isEmergencyContact: boolean;
  decryptionKeysGranted?: boolean;
  role?: 'Emergency Contact' | 'Trusted Heir' | 'Executor';
  priorityLevel?: 'High' | 'Medium' | 'Low';
}

export interface ChecklistItem {
  id: string;
  task: string;
  category: 'claims' | 'banks' | 'subscriptions' | 'documents';
  completed: boolean;
  description: string;
}

export const initialAssets: Asset[] = [];

export const initialDocuments: Document[] = [];

export const initialContacts: Contact[] = [];

export const initialChecklists: ChecklistItem[] = [];

export interface SimulatorInput {
  savings: number;
  expenses: number;
  insurance: number;
  emis: number;
  dependents: number;
}

export const defaultSimulatorInput: SimulatorInput = {
  savings: 0,
  expenses: 0,
  insurance: 0,
  emis: 0,
  dependents: 0
};
