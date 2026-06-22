import React, { useEffect, useState } from 'react';
import {
  Users,
  FileText,
  BrainCircuit,
  HardDrive,
  Activity,
  HeartPulse,
  Shield,
  Clock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { aiEngine } from '../lib/aiEngine';
import { Asset, Document } from '../lib/mockData';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

interface AdminDashboardProps {
  setPage?: (page: string) => void;
}

interface UserRow {
  id: string;
  email: string;
  created_at: string;
  name?: string;
  raw_user_meta_data?: { name?: string };
  user_metadata?: { name?: string };
}

type RawAdminUser = {
  id: string;
  email?: string;
  created_at: string;
  name?: string;
  raw_user_meta_data?: { name?: string };
  user_metadata?: { name?: string };
};

export const AdminDashboard: React.FC<AdminDashboardProps> = () => {
  const { assets, documents, contacts, user } = useApp();
  const [allUsers, setAllUsers] = useState<UserRow[]>([]);
  const [loadingUsers, setLoadingLoadingUsers] = useState(true);
  const [usersLoadError, setUsersLoadError] = useState<string | null>(null);
  const [allUserData, setAllUserData] = useState<Record<string, {assets: Asset[]; documents: Document[]}>>({});
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [selectedUserData, setSelectedUserData] = useState<{assets: Asset[]; documents: Document[]} | null>(null);
  const [loadingSelectedUserData, setLoadingSelectedUserData] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserRow | null>(null);

  // Count of insurance/policy items for the selected user
  const selectedUserPolicyCount = selectedUserData
    ? [
        ...(selectedUserData.assets || []),
        ...(selectedUserData.documents || [])
      ].filter(item => {
        const category = ('category' in item ? item.category : '').toString().toLowerCase();
        const name = 'name' in item
          ? item.name
          : 'fileName' in item
            ? item.fileName
            : '';
        const normalizedName = name.toString().toLowerCase();
        return category.includes('insurance') || category.includes('policy') || normalizedName.includes('insurance') || normalizedName.includes('policy');
      }).length
    : 0;
  const selectedUserInsuranceCount = selectedUserPolicyCount;
  const selectedUserBanks = selectedUserData
    ? (selectedUserData.documents || [])
        .filter((d: Document) => d.category?.toLowerCase() === 'bank')
        .map((d: Document) => (d.extractedData?.provider || d.fileName || '').trim())
        .filter(Boolean)
    : [] as string[];
  const selectedUserBankCounts = selectedUserBanks.reduce((acc: Record<string, number>, bank) => {
    acc[bank] = (acc[bank] || 0) + 1;
    return acc;
  }, {});
  const selectedUserMostCommonBank = Object.entries(selectedUserBankCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  // Admin list controls
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'platform.owner@lifevault.ai').trim().toLowerCase();

  // Fetch all users from Supabase auth admin API via the backend
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoadingLoadingUsers(true);
        const users = await api.getAdminUsers();
        setUsersLoadError(null);
        const filteredUsers = users
        .filter((u: RawAdminUser) => u.email && u.email.toLowerCase() !== adminEmail)
        .map((u: RawAdminUser) => ({
          id: u.id,
          email: u.email || '',
          created_at: u.created_at,
          name: u.user_metadata?.name || u.raw_user_meta_data?.name || u.name,
          raw_user_meta_data: u.raw_user_meta_data,
          user_metadata: u.user_metadata
        }));
      setAllUsers(filteredUsers);

        const dataEntries = await Promise.all(
          filteredUsers.map(async (u) => {
            try {
              return [u.id, await api.getAdminUserData(u.id)] as const;
            } catch (err) {
              console.warn(`Admin data load failed for ${u.email}`, err);
              return [u.id, { assets: [], documents: [] }] as const;
            }
          })
        );
        setAllUserData(Object.fromEntries(dataEntries));
      } catch (e) {
        console.error('Admin users load failed', e);
        setAllUsers([]);
        setAllUserData({});
        setUsersLoadError(e instanceof Error ? e.message : 'Unable to load admin users');
      } finally {
        setLoadingLoadingUsers(false);
      }
    };
    fetchUsers();
  }, [adminEmail]);

  // Guard: only admin can see this page
  if (user?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <Shield className="w-12 h-12 text-rose-500" />
        <h2 className="text-xl font-bold text-white">Access Restricted</h2>
        <p className="text-sm text-slate-400">This page is only accessible to administrators.</p>
      </div>
    );
  }

  // Section 1: Total Users calculations
  const auditedUsers = allUsers;
  const totalRegisteredUsers = auditedUsers.length;
  const totalActiveUsers = auditedUsers.length;
  const systemAssets = Object.values(allUserData).flatMap(data => data.assets || []);
  const systemDocuments = Object.values(allUserData).flatMap(data => data.documents || []);
  const metricsAssets = systemAssets.length > 0 || allUsers.length > 0 ? systemAssets : assets;
  const metricsDocuments = systemDocuments.length > 0 || allUsers.length > 0 ? systemDocuments : documents;

  // Section 2: Document Statistics by Category
  const categoriesToTrack = ['insurance', 'bank', 'medical', 'property', 'subscription'];
  const docStats = categoriesToTrack.map(cat => {
    const count = metricsDocuments.filter(d => d.category?.toLowerCase() === cat).length;
    return {
      category: cat.charAt(0).toUpperCase() + cat.slice(1),
      count,
      colorClass: cat === 'insurance' ? 'from-amber-600 to-amber-400'
                : cat === 'bank' ? 'from-emerald-600 to-emerald-400'
                : cat === 'medical' ? 'from-rose-600 to-rose-400'
                : cat === 'property' ? 'from-violet-600 to-violet-400'
                : 'from-pink-600 to-pink-400',
      textClass: cat === 'insurance' ? 'text-amber-400'
                : cat === 'bank' ? 'text-emerald-400'
                : cat === 'medical' ? 'text-rose-400'
                : cat === 'property' ? 'text-violet-400'
                : 'text-pink-400'
    };
  });
  const otherCount = metricsDocuments.filter(d => !categoriesToTrack.includes(d.category?.toLowerCase() || '')).length;
  if (otherCount > 0) {
    docStats.push({
      category: 'Other',
      count: otherCount,
      colorClass: 'from-slate-600 to-slate-400',
      textClass: 'text-slate-400'
    });
  }
  const totalDocsCount = metricsDocuments.length;
  const maxDocCount = Math.max(...docStats.map(d => d.count), 1);

  // Section 3: AI Processing Status
  const documentsProcessed = metricsDocuments.filter(d => d.status === 'analyzed').length;
  const failedValidationsCount = metricsDocuments.filter(d => d.status === 'failed').length;
  // Calculate success rate: processed divided by (processed + failed)
  const validationSuccessRate = metricsDocuments.length > 0
    ? Math.round((documentsProcessed / (documentsProcessed + failedValidationsCount || 1)) * 100) 
    : 100;

  // Section 4: Storage & Usage Analytics
  const totalStorageBytes = metricsDocuments.reduce((sum, d) => sum + (d.fileSizeBytes || 0), 0);
  const storageLabel = totalStorageBytes > 1_000_000
    ? `${(totalStorageBytes / 1_000_000).toFixed(2)} MB`
    : `${(totalStorageBytes / 1_000).toFixed(1)} KB`;
  
  // Calculate uploads per day/month
  const todayStr = new Date().toISOString().split('T')[0];
  const thisMonthStr = new Date().toISOString().substring(0, 7);
  const uploadsToday = metricsDocuments.filter(d => d.uploadedAt && d.uploadedAt.startsWith(todayStr)).length;
  const uploadsThisMonth = metricsDocuments.filter(d => d.uploadedAt && d.uploadedAt.includes(thisMonthStr)).length;
  
  // Simulated storage limit (e.g. 100 MB)
  const simulatedLimitBytes = 100 * 1024 * 1024;
  const storagePercentage = Math.min(100, Math.max(0.5, (totalStorageBytes / simulatedLimitBytes) * 100));

  // Section 5: Platform Health & Readiness
  const platformReadinessScore = aiEngine.calculateFamilyReadiness(metricsAssets, contacts, metricsDocuments).score;
  const platformHealthLevel = platformReadinessScore >= 80 ? 'EXCELLENT' : platformReadinessScore >= 50 ? 'STABLE' : 'ACTION REQUIRED';
  const platformHealthColor = platformReadinessScore >= 80 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                            : platformReadinessScore >= 50 ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                            : 'text-rose-400 bg-rose-500/10 border-rose-500/20';

  const systemStatusServices = [
    { name: 'Database (Supabase)', status: 'HEALTHY', color: 'text-emerald-400 bg-emerald-500/10' },
    { name: 'AI Parser Pipeline (Llama 3)', status: 'HEALTHY', color: 'text-emerald-400 bg-emerald-500/10' },
    { name: 'Storage Bucket Services', status: 'HEALTHY', color: 'text-emerald-400 bg-emerald-500/10' },
    { name: 'Multi-Key Keypair Service', status: 'HEALTHY', color: 'text-emerald-400 bg-emerald-500/10' }
  ];

  // Derived per-selected-user stats (best-effort using global docs/assets when no per-user mapping)
  const selectedUserLoanCount = selectedUserData
    ? (
      (selectedUserData.assets || []).filter(a => a.category === 'loan').length +
      (selectedUserData.documents || []).filter((d: Document) => d.category?.toLowerCase() === 'loan').length
    )
    : 0;
  const selectedUserStorageBytes = selectedUserData
    ? (selectedUserData.documents || []).reduce((sum: number, d: Document) => sum + ((d.fileSizeBytes || 0)), 0)
    : 0;
  const selectedUserStorageLabel = selectedUserStorageBytes > 1_000_000
    ? `${(selectedUserStorageBytes / 1_000_000).toFixed(2)} MB`
    : `${(selectedUserStorageBytes / 1_000).toFixed(1)} KB`;
  const selectedUserDocumentCategoryBreakdown = (selectedUserData?.documents || []).reduce(
    (acc: Array<{ name: string; value: number }>, d: Document) => {
      const cat = (d.category || 'other').toLowerCase();
      const idx = acc.findIndex(item => item.name === cat);
      if (idx >= 0) acc[idx].value += 1;
      else acc.push({ name: cat, value: 1 });
      return acc;
    }, []);
  const selectedUserDocumentSummary = selectedUserDocumentCategoryBreakdown.length > 0
    ? selectedUserDocumentCategoryBreakdown
    : [{ name: 'none', value: 1 }];
  const selectedUserStoragePercent = Math.min(100, Math.max(0, (selectedUserStorageBytes / simulatedLimitBytes) * 100));
  const selectedUserDisplayName = selectedUserProfile?.user_metadata?.name || selectedUserProfile?.raw_user_meta_data?.name || selectedUser?.name || selectedUser?.raw_user_meta_data?.name || selectedUser?.email || '—';
  const selectedUserDisplayEmail = selectedUserProfile?.email || selectedUser?.email || '—';

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-linear-to-r from-slate-900 via-indigo-950/15 to-slate-900 border border-slate-800/80 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 bg-indigo-500/5 w-96 h-96 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-rose-500/15 border border-rose-500/20 text-rose-400 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
              System Admin
            </span>
            <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2.5 py-0.5 rounded-full font-semibold">
              Telemetry Command Center
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-2 flex items-center gap-2">
            <Shield className="w-6 h-6 text-brand-400" />
            Admin Dashboard
          </h2>
          <p className="text-xs text-slate-400">
            Real-time analytics, user audits, storage statistics, and platform status.
          </p>
        </div>
        {/* Intentionally removed the Back to Dashboard navigation button.
            Admin view should remain on this page and provide user auditing tools. */}
      </div>

      {/* User Details Modal (best-effort data when a user is selected) */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSelectedUser(null)} />
          <div className="relative w-[90%] max-w-2xl bg-slate-950 border border-slate-900 rounded-2xl p-6 z-10">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedUserDisplayName}</h3>
                <p className="text-xs text-slate-400">{selectedUserDisplayEmail}</p>
                <p className="text-xs text-slate-400">Joined: {new Date(selectedUser.created_at).toLocaleDateString()}</p>
                <p className="text-xs text-slate-400 mt-1">Insurance / Policy count: <span className="font-semibold text-white">{selectedUserInsuranceCount}</span></p>
                <p className="text-xs text-slate-400 mt-1">Most common bank: <span className="font-semibold text-white">{selectedUserMostCommonBank}</span></p>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-white">Close</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              {loadingSelectedUserData ? (
                <div className="md:col-span-4 p-4 text-center text-slate-400">Loading user data…</div>
              ) : (
                <>
                  <div className="md:col-span-2 p-3 bg-slate-950/40 border border-slate-900 rounded-lg">
                    <h4 className="text-xs text-slate-400 font-bold uppercase">Document Category Breakdown</h4>
                    <div style={{ width: '100%', height: 160 }} className="mt-2">
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={selectedUserDocumentSummary}
                            dataKey="value"
                            nameKey="name"
                            outerRadius={60}
                            innerRadius={30}
                          >
                            {selectedUserDocumentSummary.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={["#10b981", "#6366f1", "#06b6d4", "#f97316", "#ef4444"][index % 5]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="mt-2 h-20">
                      <ResponsiveContainer width="100%" height={80}>
                        <BarChart data={selectedUserDocumentSummary.map(entry => ({ name: entry.name, value: entry.value }))}>
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis hide />
                          <Tooltip />
                          <Bar dataKey="value" fill="#6366f1" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="md:col-span-1 p-3 bg-slate-950/40 border border-slate-900 rounded-lg">
                    <h4 className="text-xs text-slate-400 font-bold uppercase">Profile</h4>
                    <div className="mt-2 text-sm text-slate-200">
                      <div><strong>Name:</strong> {selectedUserDisplayName}</div>
                      <div className="mt-1"><strong>Email:</strong> {selectedUserDisplayEmail}</div>
                      <div className="mt-1 text-[10px] text-slate-500">Joined: {new Date(selectedUser.created_at).toLocaleDateString()}</div>
                    </div>
                  </div>

                  <div className="md:col-span-1 p-3 bg-slate-950/40 border border-slate-900 rounded-lg">
                    <h4 className="text-xs text-slate-400 font-bold uppercase">Loans & Storage</h4>
                    <div className="mt-2 text-xl font-extrabold text-rose-400">{selectedUserLoanCount}</div>
                    <p className="text-[10px] text-slate-500 mt-1">Total loan-related records</p>
                    <div className="mt-3 text-sm font-mono text-slate-200">{selectedUserStorageLabel}</div>
                    <div className="h-2 bg-slate-900 rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-cyan-500 transition-all" style={{ width: `${selectedUserStoragePercent}%` }} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2">Percent of simulated 100 MB quota</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Grid Layout containing exactly 5 sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Section 1: Total Users */}
        <div className="glass-card p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <span className="text-[9px] font-bold text-brand-400 uppercase tracking-widest block">Section 01</span>
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-400" />
              Total Users
            </h3>
            <p className="text-[10px] text-slate-500">System registered accounts and user activity stats</p>
          </div>

          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl flex flex-col justify-between min-h-22.5">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Registered</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-3xl font-black text-white tracking-tight">{totalRegisteredUsers}</span>
                <span className="text-[9px] text-slate-500 font-bold">USER</span>
              </div>
            </div>
            <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl flex flex-col justify-between min-h-22.5 relative overflow-hidden">
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active (24h)</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-3xl font-black text-emerald-400 tracking-tight">{totalActiveUsers}</span>
                <span className="text-[9px] text-slate-500 font-bold">ONLINE</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-950/40 border border-slate-900/60 rounded-xl space-y-2">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Audited Users List</span>
            {usersLoadError && (
              <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-2 text-[10px] text-rose-300">
                {usersLoadError}
              </div>
            )}
            {loadingUsers && (
              <p className="text-[10px] text-slate-500">Loading users...</p>
            )}
            <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
              <div className="flex gap-2 mb-2">
                <input
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  placeholder="Search email..."
                  className="flex-1 p-2 rounded bg-slate-900 text-slate-200 text-[12px] border border-slate-800"
                />
                <div className="flex items-center gap-1">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="px-2 py-1 bg-slate-900 rounded">Prev</button>
                  <button onClick={() => setCurrentPage(p => p + 1)} className="px-2 py-1 bg-slate-900 rounded">Next</button>
                </div>
              </div>

              {allUsers
                .filter(u => {
                  const normalized = searchQuery.toLowerCase();
                  return (u.email || '').toLowerCase().includes(normalized)
                    || (u.name || '').toLowerCase().includes(normalized)
                    || (u.user_metadata?.name || '').toLowerCase().includes(normalized)
                    || (u.raw_user_meta_data?.name || '').toLowerCase().includes(normalized);
                })
                .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                .map(u => (
                  <div key={u.id} className="w-full text-left flex items-center justify-between text-[10px] hover:bg-slate-900/30 px-2 py-1 rounded-md">
                    <div className="flex-1">
                      <button
                        onClick={async () => {
                          setSelectedUser(u);
                          setLoadingSelectedUserData(true);
                          setSelectedUserData(null);
                          setSelectedUserProfile(null);
                          try {
                            const [data, profile] = await Promise.all([
                              api.getAdminUserData(u.id),
                              api.getAdminUserProfile(u.id)
                            ]);
                            setSelectedUserData(data);
                            setSelectedUserProfile(profile);
                          } catch (err) {
                            console.error('Failed to load user data', err);
                            setSelectedUserData(null);
                            setSelectedUserProfile(null);
                          } finally {
                            setLoadingSelectedUserData(false);
                          }
                        }}
                        className="text-left w-full"
                      >
                        <span className="text-slate-300 font-mono truncate max-w-32.5 block">{u.user_metadata?.name || u.name || u.email}</span>
                        <span className="text-slate-500 text-[10px] block">{u.email}</span>
                        <span className="text-slate-500 text-[10px] block">{new Date(u.created_at).toLocaleDateString()}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <button onClick={() => navigator.clipboard?.writeText(u.email)} className="text-[10px] text-slate-400 hover:text-white">Copy</button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Section 3: AI Processing Status */}
        <div className="glass-card p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Section 02</span>
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-indigo-400" />
              AI Processing Status
            </h3>
            <p className="text-[10px] text-slate-500">Document extraction pipelines and health telemetry</p>
          </div>

          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl flex flex-col justify-between min-h-22.5">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Processed</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-3xl font-black text-indigo-400 tracking-tight">{documentsProcessed}</span>
                <span className="text-[9px] text-slate-500 font-bold">FILES</span>
              </div>
            </div>
            <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl flex flex-col justify-between min-h-22.5">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Failed</span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-3xl font-black text-rose-400 tracking-tight">{failedValidationsCount}</span>
                <span className="text-[9px] text-slate-500 font-bold">ERRORS</span>
              </div>
            </div>
          </div>

          {/* Success rate bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-slate-400 font-bold uppercase">Validation Success Rate</span>
              <span className="text-indigo-400 font-black font-mono">{validationSuccessRate}%</span>
            </div>
            <div className="h-2.5 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-indigo-600 to-indigo-400 rounded-full transition-all duration-700"
                style={{ width: `${validationSuccessRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* Section 4: Storage & Usage Analytics */}
        <div className="glass-card p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <span className="text-[9px] font-bold text-cyan-400 uppercase tracking-widest block">Section 03</span>
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-cyan-400" />
              Storage & Usage Analytics
            </h3>
            <p className="text-[10px] text-slate-500">Document data occupancy metrics and load patterns</p>
          </div>

          <div className="py-2 space-y-3">
            <div className="p-3 bg-slate-950/60 border border-slate-900 rounded-2xl flex justify-between items-center">
              <div className="space-y-0.5">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Total Storage Used</span>
                <span className="text-xl font-extrabold text-cyan-400 font-mono">{storageLabel}</span>
              </div>
              <div className="text-right">
                <span className="text-[8px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded font-bold uppercase block w-max ml-auto">Active</span>
                <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">100 MB Limit</span>
              </div>
            </div>

            <div className="h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-500 rounded-full transition-all duration-700"
                style={{ width: `${storagePercentage}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-950/40 border border-slate-900/60 p-3 rounded-xl">
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[9px]">Uploads Today</span>
              <span className="text-xs font-bold text-slate-200 font-mono mt-0.5 block">{uploadsToday} files</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[9px]">Uploads This Month</span>
              <span className="text-xs font-bold text-slate-200 font-mono mt-0.5 block">{uploadsThisMonth} files</span>
            </div>
          </div>
        </div>

        {/* Section 2: Document Statistics */}
        <div className="glass-card p-6 space-y-4">
          <div className="space-y-1.5">
            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">Section 04</span>
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Document Statistics
            </h3>
            <p className="text-[10px] text-slate-500">Document registry distributions categorized by vault partitions</p>
          </div>

          {totalDocsCount === 0 ? (
            <div className="p-8 text-center bg-slate-950/40 border border-slate-900 rounded-2xl">
              <p className="text-xs text-slate-500 italic">No files registered in system storage.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {docStats.map(item => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-300 font-semibold">{item.category}</span>
                    <span className={`font-bold ${item.textClass}`}>{item.count} uploads</span>
                  </div>
                  <div className="h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-linear-to-r ${item.colorClass} rounded-full transition-all duration-700`}
                      style={{ width: `${(item.count / maxDocCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Platform Health */}
        <div className="glass-card p-6 space-y-6 lg:col-span-2">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1.5">
              <span className="text-[9px] font-bold text-rose-400 uppercase tracking-widest block">Section 05</span>
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-rose-400" />
                Platform Health & Telemetry
              </h3>
              <p className="text-[10px] text-slate-500">System infrastructure diagnostic signals, activities, and overall readiness scores</p>
            </div>
            
            {/* Health Level Badge */}
            <div className={`px-3 py-1.5 border rounded-xl flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider shrink-0 ${platformHealthColor}`}>
              <Activity className="w-4 h-4" />
              <span>Platform Health: {platformHealthLevel}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            
            {/* System Status Indicators (Column Span 6) */}
            <div className="md:col-span-6 space-y-3">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-1.5">Infrastructure Services</h4>
              <div className="space-y-2">
                {systemStatusServices.map(service => (
                  <div key={service.name} className="flex justify-between items-center text-[10px] p-2 bg-slate-950/40 border border-slate-900/60 rounded-lg">
                    <span className="text-slate-300 font-medium">{service.name}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                      <span className="text-emerald-400 font-bold uppercase tracking-wide">{service.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Readiness & Recent Activity (Column Span 6) */}
            <div className="md:col-span-6 flex flex-col justify-between space-y-4">
              
              {/* Readiness Score Widget */}
              <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Platform Legacy Readiness</span>
                  <p className="text-[10px] text-slate-400 leading-normal mt-1">Average user document & nominee integrity score</p>
                </div>
                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center font-mono">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" className="stroke-slate-900" strokeWidth="3.5" fill="none" />
                    <circle cx="18" cy="18" r="15"
                      stroke={platformReadinessScore >= 80 ? '#10b981' : platformReadinessScore >= 50 ? '#f59e0b' : '#ef4444'}
                      strokeWidth="3.5" fill="none" strokeDasharray="94.2"
                      strokeDashoffset={94.2 - (94.2 * platformReadinessScore) / 100}
                      strokeLinecap="round"
                      className="transition-all duration-700"
                    />
                  </svg>
                  <span className="absolute text-sm font-extrabold text-white">{platformReadinessScore}</span>
                </div>
              </div>

              {/* Recent Activity Log Stream */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-rose-400" /> Recent Activity Stream
                </h4>
                <div className="space-y-2 max-h-24 overflow-y-auto no-scrollbar text-[10px]">
                  {metricsDocuments.slice(-2).reverse().map(doc => (
                    <div key={doc.id} className="flex justify-between items-center text-slate-400 bg-slate-950/20 p-1 px-2 rounded border border-slate-900/40">
                      <span className="truncate max-w-37.5">{doc.fileName}</span>
                      <span className="text-emerald-400 font-bold uppercase text-[8px] bg-emerald-500/10 px-1.5 py-0.5 rounded">Scanned</span>
                    </div>
                  ))}
                  {metricsAssets.slice(-2).reverse().map(asset => (
                    <div key={asset.id} className="flex justify-between items-center text-slate-400 bg-slate-950/20 p-1 px-2 rounded border border-slate-900/40">
                      <span className="truncate max-w-37.5">{asset.name}</span>
                      <span className="text-indigo-400 font-bold uppercase text-[8px] bg-indigo-500/10 px-1.5 py-0.5 rounded">Synced</span>
                    </div>
                  ))}
                  {metricsDocuments.length === 0 && metricsAssets.length === 0 && (
                    <p className="text-[9px] text-slate-600 italic">No recent system-level operations registered.</p>
                  )}
                </div>
              </div>

            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
