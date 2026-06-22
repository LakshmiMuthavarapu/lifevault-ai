import {
  Asset,
  Document,
  Contact,
  ChecklistItem,
  SimulatorInput,
  defaultSimulatorInput
} from './mockData';

// ---------------------------------------------------------------------------
// User-scoped keys
// ---------------------------------------------------------------------------

const getScopedKey = (base: string, email: string) => {
  return `${base}_${email}`;
};

export const initUserStorage = (userEmail: string) => {
  console.log(`[Database] Initializing storage for ${userEmail}`);
  const k = (base: string) => getScopedKey(base, userEmail);
  if (localStorage.getItem(k('lifevault_assets')) === null) {
      localStorage.setItem(k('lifevault_assets'), JSON.stringify([]));
  }
  if (localStorage.getItem(k('lifevault_documents')) === null) {
      localStorage.setItem(k('lifevault_documents'), JSON.stringify([]));
  }
  if (localStorage.getItem(k('lifevault_contacts')) === null) {
      localStorage.setItem(k('lifevault_contacts'), JSON.stringify([]));
  }
  if (localStorage.getItem(k('lifevault_checklists')) === null) {
      localStorage.setItem(k('lifevault_checklists'), JSON.stringify([]));
  }
  if (localStorage.getItem(k('lifevault_simulator')) === null) {
      localStorage.setItem(k('lifevault_simulator'), JSON.stringify(defaultSimulatorInput));
  }
  if (localStorage.getItem(k('lifevault_preferences')) === null) {
    localStorage.setItem(k('lifevault_preferences'), JSON.stringify({ theme: 'dark', notificationsEnabled: true }));
  }
};

// ---------------------------------------------------------------------------
// createUserDb – returns a fully-scoped db object for one user
// ---------------------------------------------------------------------------

export const createUserDb = (userEmail: string) => {
  const k = (base: string) => getScopedKey(base, userEmail);

  return {
    // Assets CRUD
    getAssets(): Asset[] {
      const assetKey = k('lifevault_assets');
      const data = localStorage.getItem(assetKey);
      let assets: Asset[] = [];
      try {
        const parsed = data ? JSON.parse(data) : [];
        assets = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.error("Failed to parse assets", e);
      }

      const currentUser = { email: userEmail };
      console.log("Current User:", currentUser);
      console.log("Asset Key:", assetKey);
      console.log("Loaded Assets before migration:", assets);

      // Migration: assign preferred currency only if currency_code is missing
      const prefCurrency =
        localStorage.getItem('lifevault_pref_currency') || 'INR';

      let needsWrite = false;
      const migratedAssets = assets.filter(a => a !== null && typeof a === 'object').map(asset => {
        const valuation_amount =
          asset.valuation_amount !== undefined
            ? asset.valuation_amount
            : asset.value;
        const currency_code = asset.currency_code || prefCurrency;
        if (asset.valuation_amount === undefined || !asset.currency_code) {
          needsWrite = true;
        }
        return { ...asset, valuation_amount, currency_code };
      });

      if (needsWrite) {
        localStorage.setItem(k('lifevault_assets'), JSON.stringify(migratedAssets));
      }

      return migratedAssets;
    },

    saveAsset(asset: Asset): Asset {
      const assets = this.getAssets();
      const index = assets.findIndex(a => a.id === asset.id);
      if (index >= 0) {
        assets[index] = asset;
      } else {
        assets.push(asset);
      }
      localStorage.setItem(k('lifevault_assets'), JSON.stringify(assets));
      return asset;
    },

    deleteAsset(id: string): boolean {
      const assets = this.getAssets();
      const filtered = assets.filter(a => a.id !== id);
      localStorage.setItem(k('lifevault_assets'), JSON.stringify(filtered));
      return true;
    },

    // Documents CRUD
    getDocuments(): Document[] {
      const data = localStorage.getItem(k('lifevault_documents'));
      try {
        const parsed = data ? JSON.parse(data) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    },

    addDocument(doc: Document): Document {
      const docs = this.getDocuments();
      docs.push(doc);
      localStorage.setItem(k('lifevault_documents'), JSON.stringify(docs));
      return doc;
    },

    updateDocument(doc: Document): Document {
      const docs = this.getDocuments();
      const index = docs.findIndex(d => d.id === doc.id);
      if (index >= 0) {
        docs[index] = doc;
      }
      localStorage.setItem(k('lifevault_documents'), JSON.stringify(docs));
      return doc;
    },

    deleteDocument(id: string): boolean {
      const docs = this.getDocuments();
      const filtered = docs.filter(d => d.id !== id);
      localStorage.setItem(k('lifevault_documents'), JSON.stringify(filtered));
      return true;
    },

    // Contacts CRUD
    getContacts(): Contact[] {
      const data = localStorage.getItem(k('lifevault_contacts'));
      try {
        const parsed = data ? JSON.parse(data) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    },

    saveContact(contact: Contact): Contact {
      const contacts = this.getContacts();
      const index = contacts.findIndex(c => c.id === contact.id);
      if (index >= 0) {
        contacts[index] = contact;
      } else {
        contacts.push(contact);
      }
      localStorage.setItem(k('lifevault_contacts'), JSON.stringify(contacts));
      return contact;
    },

    deleteContact(id: string): boolean {
      const contacts = this.getContacts();
      const filtered = contacts.filter(c => c.id !== id);
      localStorage.setItem(k('lifevault_contacts'), JSON.stringify(filtered));
      return true;
    },

    // Checklists CRUD
    getChecklist(): ChecklistItem[] {
      const data = localStorage.getItem(k('lifevault_checklists'));
      try {
        const parsed = data ? JSON.parse(data) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    },

    toggleChecklist(id: string): ChecklistItem | null {
      const items = this.getChecklist();
      const item = items.find(i => i.id === id);
      if (item) {
        item.completed = !item.completed;
        localStorage.setItem(k('lifevault_checklists'), JSON.stringify(items));
        return item;
      }
      return null;
    },

    saveChecklistItem(item: ChecklistItem): ChecklistItem {
      const items = this.getChecklist();
      const index = items.findIndex(i => i.id === item.id);
      if (index >= 0) {
        items[index] = item;
      } else {
        items.push(item);
      }
      localStorage.setItem(k('lifevault_checklists'), JSON.stringify(items));
      return item;
    },

    resetChecklists(): void {
      localStorage.setItem(k('lifevault_checklists'), JSON.stringify([]));
    },

    // Simulator CRUD
    getSimulatorInput(): SimulatorInput {
      const data = localStorage.getItem(k('lifevault_simulator'));
      return data ? JSON.parse(data) : defaultSimulatorInput;
    },

    saveSimulatorInput(input: SimulatorInput): void {
      localStorage.setItem(k('lifevault_simulator'), JSON.stringify(input));
    },

    // Preferences CRUD
    getPreferences(): { theme: 'light' | 'dark', notificationsEnabled: boolean } {
      const data = localStorage.getItem(k('lifevault_preferences'));
      return data ? JSON.parse(data) : { theme: 'dark', notificationsEnabled: true };
    },

    // Reset only this user's data (does NOT touch other users or global keys)
    resetToDefault(): void {
      localStorage.removeItem(k('lifevault_assets'));
      localStorage.removeItem(k('lifevault_documents'));
      localStorage.removeItem(k('lifevault_contacts'));
      localStorage.removeItem(k('lifevault_checklists'));
      localStorage.removeItem(k('lifevault_simulator'));
      initUserStorage(userEmail);
    }
  };
};

// ---------------------------------------------------------------------------
// Backwards-compatible no-op `db` export so any file that still imports `db`
// does not break at compile time. AppContext creates its own scoped instance.
// ---------------------------------------------------------------------------
export const db = createUserDb('__anonymous__');

// Legacy global initStorage is kept for safety but does nothing meaningful now
export const initStorage = () => { /* no-op – use initUserStorage(email) */ };
