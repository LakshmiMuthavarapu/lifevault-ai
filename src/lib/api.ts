import { supabase } from './supabaseClient';
import { Asset, Document } from './mockData';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

const getAuthHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session?.access_token || ''}`
  };
};

export const api = {
  getAssets: async (): Promise<Asset[]> => {
    const headers = await getAuthHeaders();
    console.log("Request URL", `${API_BASE_URL}/api/assets`);
    const res = await fetch(`${API_BASE_URL}/api/assets`, { headers });
    console.log("Response Status", res.status);
    if (!res.ok) {
      const errText = await res.text();
      console.error("API ERROR:", errText);
      throw new Error(`Failed to fetch assets: ${errText}`);
    }
    return res.json();
  },
  
  createAsset: async (asset: Omit<Asset, 'id'>): Promise<Asset> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/assets`, {
      method: 'POST',
      headers,
      body: JSON.stringify(asset)
    });
    if (!res.ok) {
      const errorBody = await res.json();
      console.error("BACKEND ERROR:", errorBody);
      throw new Error(errorBody.error || JSON.stringify(errorBody));
    }
    return res.json();
  },

  updateAsset: async (asset: Asset): Promise<Asset> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/assets/${asset.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(asset)
    });
    if (!res.ok) throw new Error('Failed to update asset');
    return res.json();
  },

  deleteAsset: async (id: string): Promise<void> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/assets/${id}`, {
      method: 'DELETE',
      headers
    });
    if (!res.ok) throw new Error('Failed to delete asset');
  },

  getDocuments: async (): Promise<Document[]> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/documents`, { headers });
    if (!res.ok) {
      const errText = await res.text();
      console.error("API ERROR:", errText);
      throw new Error(`Failed to fetch documents: ${errText}`);
    }
    return res.json();
  },

  createDocument: async (doc: any): Promise<Document> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/documents`, {
      method: 'POST',
      headers,
      body: JSON.stringify(doc)
    });
    if (!res.ok) throw new Error('Failed to create document');
    return res.json();
  },

  deleteDocument: async (id: string): Promise<void> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/documents/${id}`, {
      method: 'DELETE',
      headers
    });
    if (!res.ok) throw new Error('Failed to delete document');
  },

  chat: async (query: string, history: any[], context: any): Promise<{ response: string }> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, history, context })
    });
    if (!res.ok) throw new Error('Failed to fetch chat response');
    return res.json();
  },

  analyzeDocument: async (fileName: string, fileText: string, category: string, prefCurrency: string): Promise<any> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/analyze-document`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ fileName, fileText, category, prefCurrency })
    });
    if (!res.ok) throw new Error('Failed to analyze document');
    return res.json();
  },

  generateInsights: async (context: any): Promise<any> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/generate-insights`, {
      method: 'POST',
      headers,
      body: JSON.stringify(context)
    });
    if (!res.ok) throw new Error('Failed to generate insights');
    return res.json();
  }

,

  // Admin endpoints
  getAdminUsers: async (): Promise<Array<{id: string; email: string; created_at: string}>> => {
    const headers = await getAuthHeaders();
    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}/api/admin/users`, { headers });
    } catch (err) {
      throw new Error(`Backend API is not running at ${API_BASE_URL}. Start it with: npm run backend`);
    }
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to fetch admin users: ${errText}`);
    }
    return res.json();
  },

  getAdminUserData: async (userId: string): Promise<{assets: Asset[]; documents: Document[]}> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/data`, { headers });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to fetch admin user data: ${errText}`);
    }
    return res.json();
  }
  ,
  getAdminUserProfile: async (userId: string): Promise<{id: string; email: string; created_at: string; user_metadata?: any}> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, { headers });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to fetch admin user profile: ${errText}`);
    }
    return res.json();
  }
  ,
  // User contacts export
  pushUserContacts: async (contacts: any[]): Promise<void> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/users/contacts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ contacts })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to push contacts: ${errText}`);
    }
  },

  getAdminUserContacts: async (userId: string): Promise<{contacts: any[]}> => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/contacts`, { headers });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to fetch admin user contacts: ${errText}`);
    }
    return res.json();
  }
};
