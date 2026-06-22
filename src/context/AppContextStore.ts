import { createContext } from 'react';
import { Asset, Document, Contact, ChecklistItem, SimulatorInput } from '../lib/mockData';
import { Alert, SecurityScoreReport } from '../lib/aiEngine';

export interface AppContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  user: { id: string; name: string; email: string; isPremium: boolean; role: 'user' | 'admin' } | null;
  login: (email: string, name: string) => void;
  logout: () => void;

  assets: Asset[];
  assetsError: string | null;
  documents: Document[];
  contacts: Contact[];
  checklist: ChecklistItem[];
  simulatorInput: SimulatorInput;
  emergencyMode: boolean;

  alerts: Alert[];
  securityReport: SecurityScoreReport;

  addAsset: (asset: Omit<Asset, 'id'>) => Promise<Asset>;
  editAsset: (asset: Asset) => Promise<Asset>;
  deleteAsset: (id: string) => Promise<void>;

  addContact: (contact: Omit<Contact, 'id'>) => Contact;
  editContact: (contact: Contact) => Contact;
  deleteContact: (id: string) => void;
  exportContacts: () => Promise<{ success: boolean; error?: string }>;

  getFileText: (file: File) => Promise<string>;
  uploadDocument: (file: File, category: string, preExtractedAnalysis?: unknown) => Promise<Document>;
  deleteDocument: (id: string) => Promise<void>;
  reAnalyzeDocument: (docId: string) => Promise<void>;

  toggleChecklistItem: (id: string) => void;
  addChecklistItem: (item: ChecklistItem) => void;
  saveSimulator: (input: SimulatorInput) => void;
  setEmergencyMode: (val: boolean) => void;
  triggerEmergencyPlan: () => void;
  resetAllData: () => void;
  prefCurrency: string;
  changePrefCurrency: (code: string) => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);
