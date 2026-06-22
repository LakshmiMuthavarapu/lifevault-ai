import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Asset, Document, Contact, ChecklistItem, SimulatorInput, defaultSimulatorInput } from '../lib/mockData';
import { createUserDb, initUserStorage } from '../lib/database';
import { aiEngine, Alert, SecurityScoreReport } from '../lib/aiEngine';
import { getDefaultCurrency, formatCurrency } from '../lib/currency';
import { supabase } from '../lib/supabaseClient';
import { api } from '../lib/api';
import { normalizeExtractedData } from '../lib/documentExtraction';
import { extractTextFromDocumentBlob, extractTextFromImageFile, extractTextFromPdfFile } from '../lib/pdfTextExtraction';

// The type returned by createUserDb
type UserDb = ReturnType<typeof createUserDb>;

interface AppContextType {
  // Theme state
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Auth state
  user: { id: string; name: string; email: string; isPremium: boolean; role: 'user' | 'admin' } | null;
  login: (email: string, name: string) => void;
  logout: () => void;

  // App active state variables
  assets: Asset[];
  assetsError: string | null;
  documents: Document[];
  contacts: Contact[];
  checklist: ChecklistItem[];
  simulatorInput: SimulatorInput;
  emergencyMode: boolean;
  
  // Computed parameters
  alerts: Alert[];
  securityReport: SecurityScoreReport;

  // Mutators
  addAsset: (asset: Omit<Asset, 'id'>) => Promise<Asset>;
  editAsset: (asset: Asset) => Promise<Asset>;
  deleteAsset: (id: string) => Promise<void>;
  
  addContact: (contact: Omit<Contact, 'id'>) => Contact;
  editContact: (contact: Contact) => Contact;
  deleteContact: (id: string) => void;
  
  getFileText: (file: File) => Promise<string>;
  uploadDocument: (file: File, category: string, preExtractedAnalysis?: any) => Promise<Document>;
  deleteDocument: (id: string) => void;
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

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [user, setUser] = useState<AppContextType['user']>(null);
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [simulatorInput, setSimulatorInput] = useState<SimulatorInput>(defaultSimulatorInput);
  const [emergencyMode, setEmergencyMode] = useState<boolean>(false);
  const [prefCurrency, setPrefCurrency] = useState<string>(() => {
    return localStorage.getItem('lifevault_pref_currency') || getDefaultCurrency();
  });

  // Keep a ref to the currently active user-scoped db instance.
  // Using a ref means we never recreate it on every render.
  const dbRef = useRef<UserDb | null>(null);

  /** Returns the active db instance. Throws if no user is logged in. */
  const getDb = (): UserDb => {
    if (!dbRef.current) {
      throw new Error('No user is logged in – db is not initialised.');
    }
    return dbRef.current;
  };

  const changePrefCurrency = (code: string) => {
    localStorage.setItem('lifevault_pref_currency', code);
    setPrefCurrency(code);
    refreshData();
  };

  const extractDocumentText = async (doc: Document): Promise<string> => {
    let text = '';

    if (doc.storagePath) {
      try {
        const { data, error } = await supabase.storage.from('Documents').download(doc.storagePath);
        if (!error && data) {
          text = await extractTextFromDocumentBlob(data, doc.fileName);
        } else if (error) {
          console.warn('[PDF Extraction] Supabase download failed:', error.message);
        }
      } catch (e) {
        console.warn('[PDF Extraction] Could not download from storage:', e);
      }
    }

    if (!text && doc.fileUrl) {
      try {
        const res = await fetch(doc.fileUrl);
        if (res.ok) {
          const blob = await res.blob();
          text = await extractTextFromDocumentBlob(blob, doc.fileName);
        }
      } catch (e) {
        console.warn('[PDF Extraction] Could not fetch public file URL:', e);
      }
    }

    if (!text || text.replace(/\s+/g, '').length < 20) {
      console.warn(
        `[PDF Extraction] Insufficient text for ${doc.fileName} (${text?.length || 0} chars). ` +
        'AI will have limited document content to parse.'
      );
      text = [
        `Document File: ${doc.fileName}`,
        `Category: ${doc.category}`,
        `File Size: ${doc.fileSize}`,
        text?.trim() ? `Partial Extracted Content:\n${text.trim()}` : '',
      ].filter(Boolean).join('\n');
    }

    return text.substring(0, 10000);
  };

  const triggerBackgroundAnalysis = async (doc: Document) => {
    if (!user) return;
    const cacheKey = `lifevault_doc_extraction_${user.email}_${doc.id}`;
    if (localStorage.getItem(cacheKey)) return;

    localStorage.setItem(cacheKey, 'processing');

    try {
      console.log(`[AI Extraction] Starting background analysis for ${doc.fileName}`);
      const text = await extractDocumentText(doc);
      console.log(`[AI Extraction] Extracted text length: ${text.length}`);
      console.log(`[AI Extraction] Text preview: ${text.substring(0, 200)}`);
      
      const analysis = normalizeExtractedData(await api.analyzeDocument(doc.fileName, text, doc.category, prefCurrency));
      console.log(`[AI Extraction] Analysis result:`, analysis);
      localStorage.setItem(cacheKey, JSON.stringify(analysis));
      
      setDocuments(prev => prev.map(d => d.id === doc.id ? { ...d, extractedData: analysis } : d));
    } catch (err) {
      console.error(`[AI Extraction] Background analysis failed for ${doc.id}:`, err);
      localStorage.removeItem(cacheKey);
    }
  };

  const reAnalyzeDocument = async (docId: string) => {
    if (!user) return;
    const doc = documents.find(d => d.id === docId);
    if (!doc) return;

    // Clear cache to force fresh extraction
    const cacheKey = `lifevault_doc_extraction_${user.email}_${doc.id}`;
    localStorage.removeItem(cacheKey);
    localStorage.setItem(cacheKey, 'processing');

    try {
      console.log(`[AI Re-Analysis] Force re-analyzing ${doc.fileName}`);
      const text = await extractDocumentText(doc);
      console.log(`[AI Re-Analysis] Extracted text length: ${text.length}`);
      console.log(`[AI Re-Analysis] Text preview: ${text.substring(0, 300)}`);
      
      const analysis = normalizeExtractedData(await api.analyzeDocument(doc.fileName, text, doc.category, prefCurrency));
      console.log(`[AI Re-Analysis] Result:`, analysis);
      localStorage.setItem(cacheKey, JSON.stringify(analysis));
      
      setDocuments(prev => prev.map(d => d.id === doc.id ? { ...d, extractedData: analysis } : d));
    } catch (err) {
      console.error(`[AI Re-Analysis] Failed for ${doc.id}:`, err);
      localStorage.removeItem(cacheKey);
      throw err;
    }
  };

  // ---------------------------------------------------------------------------
  // Data refresh – reads from the currently-scoped db
  // ---------------------------------------------------------------------------
  const refreshData = async () => {
    if (!dbRef.current) return;
    const d = dbRef.current;
    
    // Fetch assets from backend API asynchronously
    try {
      const backendAssets = await api.getAssets();
      setAssets(backendAssets);
      setAssetsError(null);
      console.log("Assets from API", backendAssets);
    } catch (err) {
      console.error('Failed to load assets from backend', err);
      setAssetsError("Unable to load assets");
      setAssets([]);
    }

    // Fetch documents from backend API asynchronously
    try {
      const backendDocuments = await api.getDocuments();
      const mergedDocs = await Promise.all(backendDocuments.map(async (doc) => {
        if (!user) return doc;
        const cacheKey = `lifevault_doc_extraction_${user.email}_${doc.id}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached && cached !== 'processing') {
          try {
            const parsed = normalizeExtractedData(JSON.parse(cached));
            return { ...doc, extractedData: parsed };
          } catch (e) {
            console.error("Failed to parse cached extraction", e);
          }
        } else if (!cached) {
          triggerBackgroundAnalysis(doc);
        }
        return doc;
      }));
      setDocuments(mergedDocs);
    } catch (err) {
      console.error('Failed to load documents from backend', err);
      setDocuments([]);
    }

    const loadedContacts = d.getContacts();

    console.log("Current User", user);
    console.log("Loaded Contacts", loadedContacts);

    setContacts(loadedContacts);
    setChecklist(d.getChecklist());
    setSimulatorInput(d.getSimulatorInput());
  };

  // ---------------------------------------------------------------------------
  // Boot: restore session from localStorage
  // ---------------------------------------------------------------------------
  useEffect(() => {
    // Restore saved theme preference
    const savedTheme = (localStorage.getItem('lifevault_theme') as 'light' | 'dark') || 'dark';
    setTheme(savedTheme);
    document.body.className = savedTheme === 'light' ? 'light' : '';

    // Supabase Auth Listener
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const email = session.user.email!;
        const name = session.user.user_metadata?.name || 'User';
        const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'platform.owner@lifevault.ai').trim().toLowerCase();
        const role = email.toLowerCase() === adminEmail ? 'admin' : 'user';
        
        initUserStorage(email);
        dbRef.current = createUserDb(email);
        setUser({ id: session.user.id, name, email, isPremium: true, role });

        // Register user in user_registry for admin visibility
        try {
          const { data: { session: currentSession } } = await supabase.auth.getSession();
          if (currentSession?.access_token) {
            await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/users/register`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentSession.access_token}`
              },
              body: JSON.stringify({})
            }).catch(err => console.warn('User registration failed (non-critical):', err));
          }
        } catch (e) {
          console.warn('Could not register user:', e);
        }

        // One-time migration check
        const migrationKey = `lifevault_assets_migrated_${email}`;
        if (!localStorage.getItem(migrationKey)) {
           console.log("Running one-time asset migration...");
           const localAssets = dbRef.current.getAssets();
           if (localAssets.length > 0) {
             for (const asset of localAssets) {
               try {
                 const { id, ...assetData } = asset;
                 await api.createAsset(assetData);
               } catch (e) {
                 console.error("Migration failed for asset", asset, e);
               }
             }
           }
           localStorage.setItem(migrationKey, 'true');
        }

        refreshData();
      } else {
        setUser(null);
        dbRef.current = null;
        setAssets([]);
        setAssetsError(null);
        setDocuments([]);
        setContacts([]);
        setChecklist([]);
        setSimulatorInput(defaultSimulatorInput);
        setEmergencyMode(false);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleTheme = () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('lifevault_theme', next);
    document.body.className = next === 'light' ? 'light' : '';
  };

  // ---------------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------------
  const login = (email: string, name: string) => {
    // Legacy method - auth is now managed by Supabase
    // setUser({ id: 'temp', name, email, isPremium: true, role: email.toLowerCase() === 'admin@lifevault.ai' ? 'admin' : 'user' });
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  // ---------------------------------------------------------------------------
  // Mutators – all delegate to the scoped db
  // ---------------------------------------------------------------------------
  const addAsset = async (assetData: Omit<Asset, 'id'>) => {
    const currency_code = assetData.currency_code || prefCurrency || getDefaultCurrency();
    const valuation_amount = assetData.valuation_amount !== undefined ? assetData.valuation_amount : assetData.value;
    
    const newAsset = await api.createAsset({
      ...assetData,
      valuation_amount,
      currency_code,
      value: valuation_amount,
    });
    
    await refreshData();
    return newAsset;
  };

  const editAsset = async (asset: Asset) => {
    const currency_code = asset.currency_code || prefCurrency || getDefaultCurrency();
    const valuation_amount = asset.valuation_amount !== undefined ? asset.valuation_amount : asset.value;
    
    const updatedAsset = await api.updateAsset({
      ...asset,
      valuation_amount,
      currency_code,
      value: valuation_amount
    });
    
    await refreshData();
    return updatedAsset;
  };

  const deleteAsset = async (id: string) => {
    await api.deleteAsset(id);
    await refreshData();
  };

  const addContact = (contactData: Omit<Contact, 'id'>) => {
    const d = getDb();
    const newContact: Contact = {
      ...contactData,
      id: `c_${Date.now()}`
    };
    d.saveContact(newContact);
    refreshData();
    return newContact;
  };

  const editContact = (contact: Contact) => {
    getDb().saveContact(contact);
    refreshData();
    return contact;
  };

  const deleteContact = (id: string) => {
    getDb().deleteContact(id);
    refreshData();
  };

  const getFileText = async (file: File): Promise<string> => {
    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      try {
        return await extractTextFromPdfFile(file);
      } catch (e) {
        console.error('PDF parsing failed:', e);
      }
    }

    if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|tiff?)$/i.test(file.name)) {
      try {
        return await extractTextFromImageFile(file);
      } catch (e) {
        console.error('Image OCR failed:', e);
      }
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string || '').substring(0, 10000));
      reader.onerror = () => resolve('');
      reader.readAsText(file);
    });
  };

  // ---------------------------------------------------------------------------
  // Documents
  // ---------------------------------------------------------------------------
  const uploadDocument = async (file: File, category: string, preExtractedAnalysis?: any): Promise<Document> => {
    console.log("File selected:", file.name);
    console.log("Upload started");

    if (!user) throw new Error("Must be logged in to upload");

    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}-${Date.now()}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;
    
    const { data: storageData, error: storageError } = await supabase.storage
      .from('Documents')
      .upload(filePath, file);
      
    if (storageError) {
      console.log("Upload error:", storageError);
      throw storageError;
    }
    
    console.log("Upload success:", storageData);
    
    const { data: urlData } = supabase.storage.from('Documents').getPublicUrl(filePath);
    const publicUrl = urlData.publicUrl;
    
    const newDoc = await api.createDocument({
      fileName: file.name,
      category,
      fileSizeBytes: file.size,
      fileUrl: publicUrl,
      storagePath: filePath
    });

    if (preExtractedAnalysis) {
      const cacheKey = `lifevault_doc_extraction_${user.email}_${newDoc.id}`;
      localStorage.setItem(cacheKey, JSON.stringify(normalizeExtractedData(preExtractedAnalysis)));
    } else {
      // Run AI Extraction in background
      setTimeout(async () => {
        try {
          console.log(`[AI Extraction] Starting extraction for ${file.name}`);
          const fileText = await getFileText(file);
          const analysis = normalizeExtractedData(
            await api.analyzeDocument(file.name, fileText, category, prefCurrency)
          );
          const cacheKey = `lifevault_doc_extraction_${user.email}_${newDoc.id}`;
          localStorage.setItem(cacheKey, JSON.stringify(analysis));
          
          // Refresh data to update state
          await refreshData();
        } catch (err) {
          console.error("AI extraction failed in background:", err);
        }
      }, 100);
    }

    await refreshData();
    return newDoc;
  };

  const deleteDocument = async (id: string) => {
    try {
      console.log("DELETE STARTED");
      
      const doc = documents.find(d => d.id === id);
      console.log("DOCUMENT OBJECT:", doc);
      if (!doc) return;

      console.log("storage_path:", doc.storagePath);
      console.log("file_path:", doc.fileUrl); // legacy fallback check
      console.log("fileName:", doc.fileName);
      console.log("category:", doc.category);
      
      let storageResult = null;
      if (doc.storagePath) {
        const { data, error } = await supabase.storage
          .from('Documents')
          .remove([doc.storagePath]);
          
        storageResult = { data, error };
        if (error) throw error;
      }

      console.log("DOCUMENT ID:", doc.id);
      console.log("DB DELETE START");
      const { data: result, error } = await supabase
        .from('documents')
        .delete()
        .eq('id', id);
        
      console.log("DB DELETE RESULT:", result);
      console.log("DB DELETE ERROR:", error);
      
      if (error) throw error;
      
      console.log("DELETE STORAGE RESULT", storageResult);
      console.log("DELETE COMPLETE");
      
      // Only remove document from React state AFTER successful database deletion
      setDocuments(prev => prev.filter(d => d.id !== id));
      await refreshData();
    } catch (err) {
      console.error("delete error:", err);
    }
  };

  // ---------------------------------------------------------------------------
  // Checklist & Simulator
  // ---------------------------------------------------------------------------
  const toggleChecklistItem = (id: string) => {
    getDb().toggleChecklist(id);
    refreshData();
  };

  const addChecklistItem = (item: ChecklistItem) => {
    getDb().saveChecklistItem(item);
    refreshData();
  };

  const saveSimulator = (input: SimulatorInput) => {
    getDb().saveSimulatorInput(input);
    setSimulatorInput(input);
  };

  // ---------------------------------------------------------------------------
  // Emergency Plan
  // ---------------------------------------------------------------------------
  const triggerEmergencyPlan = () => {
    const d = getDb();
    const currentChecklist = d.getChecklist();
    
    const addIfMissing = (id: string, task: string, category: 'claims' | 'banks' | 'subscriptions' | 'documents', description: string) => {
      if (!currentChecklist.some(item => item.id === id)) {
        d.saveChecklistItem({ id, task, category, completed: false, description });
      }
    };

    addIfMissing('ch_death_cert', 'Obtain Certified Copies of Death Certificate', 'documents', 'Secure at least 5-10 certified copies from the medical examiner. Required for all asset transfers, bank claims, and closures.');
    addIfMissing('ch_credit_freeze', 'Request Credit Freeze with Credit Bureaus', 'banks', 'Contact Equifax, Experian, and TransUnion to place a deceased freeze on the credit profile.');

    contacts.forEach(c => {
      if (c.isEmergencyContact) {
        addIfMissing(`ch_contact_${c.id}`, `Notify ${c.name} (${c.relationship})`, 'documents', `Call at ${c.phone} or email ${c.email} to notify of emergency mode activation and coordinate decryption code handovers.`);
      }
    });

    assets.filter(a => a.category === 'insurance').forEach(asset => {
      addIfMissing(
        `ch_asset_${asset.id}`,
        `File Claim: ${asset.name} (${asset.provider})`,
        'claims',
        `Initiate payout claim for policy #${asset.policyNumber || 'N/A'}. Claim value: ${formatCurrency(asset.valuation_amount || asset.value, asset.currency_code)}. Designated Nominee: ${asset.nomineeName || '⚠️ Not Designated'}.`
      );
    });

    assets.filter(a => ['bank', 'investment', 'loan'].includes(a.category)).forEach(asset => {
      const isLoan = asset.category === 'loan';
      const action = isLoan ? 'Settle Mortgage/Loan' : 'Request account freeze and fund release';
      addIfMissing(
        `ch_asset_${asset.id}`,
        `${action}: ${asset.name} (${asset.provider})`,
        'banks',
        `${isLoan ? 'Loan obligation' : 'Financial account'} #${asset.policyNumber || 'N/A'}. Current value: ${formatCurrency(asset.valuation_amount || asset.value, asset.currency_code)}. Beneficiary nominee: ${asset.nomineeName || '⚠️ Not Designated'}.`
      );
    });

    assets.filter(a => a.category === 'property').forEach(asset => {
      addIfMissing(
        `ch_asset_${asset.id}`,
        `Retrieve deed: ${asset.name}`,
        'documents',
        `Obtain property documentation filed under reference #${asset.policyNumber || 'N/A'} from ${asset.provider}. Value: ${formatCurrency(asset.valuation_amount || asset.value, asset.currency_code)}. Nominee designated: ${asset.nomineeName || '⚠️ Not Designated'}.`
      );
    });

    assets.filter(a => a.category === 'medical').forEach(asset => {
      addIfMissing(
        `ch_asset_${asset.id}`,
        `Request medical transfer ledger: ${asset.name}`,
        'documents',
        `Retrieve healthcare ledger #${asset.policyNumber || 'N/A'} from ${asset.provider}.`
      );
    });

    assets.filter(a => a.category === 'subscription').forEach(asset => {
      addIfMissing(
        `ch_asset_${asset.id}`,
        `Cancel subscription: ${asset.name}`,
        'subscriptions',
        `Terminate subscription for ${asset.provider} (Ref: ${asset.policyNumber || 'N/A'}). Cost: ${formatCurrency(asset.valuation_amount || asset.value, asset.currency_code)}/yr.`
      );
    });

    setEmergencyMode(true);
    refreshData();
  };

  // ---------------------------------------------------------------------------
  // Reset – only wipes THIS user's data
  // ---------------------------------------------------------------------------
  const resetAllData = () => {
    getDb().resetToDefault();
    refreshData();
  };

  // Export contacts from the user's local scoped DB to the backend for admin visibility
  const exportContacts = async () => {
    if (!user) throw new Error('Not logged in');
    try {
      const d = getDb();
      const contactsToSend = d.getContacts();
      await api.pushUserContacts(contactsToSend);
      return { success: true };
    } catch (e) {
      console.error('Export contacts failed:', e);
      return { success: false, error: e.message };
    }
  };

  // ---------------------------------------------------------------------------
  // Reactive computations
  // ---------------------------------------------------------------------------
  const alerts = aiEngine.detectAlerts(assets, contacts);
  const securityReport = aiEngine.calculateSecurityScore(assets, contacts, simulatorInput, documents, prefCurrency);

  return (
    <AppContext.Provider value={{
      theme,
      toggleTheme,
      user,
      login,
      logout,
      assets,
      assetsError,
      documents,
      contacts,
      checklist,
      simulatorInput,
      emergencyMode,
      alerts,
      securityReport,
      addAsset,
      editAsset,
      deleteAsset,
      addContact,
      editContact,
      deleteContact,
      getFileText,
      uploadDocument,
      deleteDocument,
      reAnalyzeDocument,
      toggleChecklistItem,
      addChecklistItem,
      saveSimulator,
      setEmergencyMode,
      triggerEmergencyPlan,
      resetAllData,
      exportContacts,
      prefCurrency,
      changePrefCurrency
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
