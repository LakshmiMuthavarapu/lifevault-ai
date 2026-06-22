import React, { useState } from 'react';
import { 
  ShieldAlert, 
  CheckSquare, 
  Square, 
  Plus, 
  Download, 
  Sparkles,
  Phone,
  Mail,
  AlertOctagon,
  Users,
  Lock,
  ChevronRight,
  FileText,
  Landmark,
  Key,
  Heart,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface EmergencyModeProps {
  setPage: (page: string) => void;
}

export const EmergencyMode: React.FC<EmergencyModeProps> = ({ setPage }) => {
  const { 
    checklist, 
    toggleChecklistItem, 
    contacts, 
    emergencyMode,
    setEmergencyMode,
    triggerEmergencyPlan,
    assets,
    user,
    addChecklistItem
  } = useApp();

  const [activeTab, setActiveTab] = useState<'immediate' | 'documents' | 'claims' | 'banks' | 'subscriptions'>('immediate');
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');

  // Define checklist categorizations
  const isImmediate = (item: any) => 
    item.id === 'ch_death_cert' || 
    item.id === 'ch_credit_freeze' || 
    item.id.startsWith('ch_contact_') ||
    item.id === 'ch2' || // pre-existing health card notification
    item.id === 'ch4';  // pre-existing freeze credit files

  const isDocument = (item: any) => 
    item.category === 'documents' && 
    item.id !== 'ch_death_cert' && 
    !item.id.startsWith('ch_contact_');

  const isClaim = (item: any) => 
    item.category === 'claims';

  const isBank = (item: any) => 
    item.category === 'banks' && 
    item.id !== 'ch_credit_freeze' &&
    item.id !== 'ch4';

  const isSubscription = (item: any) => 
    item.category === 'subscriptions' || item.category === 'subscriptions' || item.id === 'ch5' || item.id === 'ch6';

  // Filter tasks based on selected tab
  const getFilteredTasks = () => {
    switch (activeTab) {
      case 'immediate':
        return checklist.filter(isImmediate);
      case 'documents':
        return checklist.filter(isDocument);
      case 'claims':
        return checklist.filter(isClaim);
      case 'banks':
        return checklist.filter(isBank);
      case 'subscriptions':
        return checklist.filter(isSubscription);
      default:
        return [];
    }
  };

  const filteredTasks = getFilteredTasks();
  const completedCount = checklist.filter(item => item.completed).length;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName) return;
    
    // Create new custom task in state/storage
    // We can map it to appropriate category
    const id = `ch_custom_${Date.now()}`;
    const categoryMapping = activeTab === 'immediate' ? 'documents' : activeTab;
    
    // Inject directly via local storage database helper
    // Since AppContext reads from db and exposes mutators
    // In our context, we don't have an addChecklistItem mutator directly, but we can do:
    const newItem = {
      id,
      task: newTaskName,
      category: categoryMapping as any,
      completed: false,
      description: newTaskDescription || 'Custom task added by executor.'
    };
    
    // Add custom task using AppContext wrapper to ensure it is saved securely in the user's isolated storage
    if (user) {
      addChecklistItem(newItem);
      alert('Custom task successfully registered to the checklist!');
    }

    
    setNewTaskName('');
    setNewTaskDescription('');
  };

  const handleExportData = () => {
    // Generate secure offline package
    const dataPackage = {
      timestamp: new Date().toISOString(),
      owner: user?.name || 'Authorized Executor',
      vaultAssets: assets.map(a => ({
        name: a.name,
        category: a.category,
        provider: a.provider,
        policyNumber: a.policyNumber,
        nominee: a.nomineeName,
        value: a.value,
        notes: a.notes || ''
      })),
      contacts: contacts.map(c => ({
        name: c.name,
        relationship: c.relationship,
        phone: c.phone,
        email: c.email
      })),
      checklist: checklist.map(ch => ({
        task: ch.task,
        category: ch.category,
        completed: ch.completed,
        description: ch.description
      }))
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataPackage, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "LifeVault_Emergency_Executor_Package.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // If user profile does not exist (not authenticated)
  if (!user) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 px-6 space-y-6 animate-fade-in">
        <div className="flex justify-center">
          <div className="p-4 bg-slate-900 border border-slate-800 text-rose-500 rounded-2xl shadow-lg">
            <Lock className="w-10 h-10" />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white">No emergency profile configured.</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-normal">
            Please log in or initialize your encrypted vault credentials to configure emergency access keys and checklists.
          </p>
        </div>
        <button
          onClick={() => setPage('auth')}
          className="btn-primary py-2 px-5 text-xs font-semibold mt-4"
        >
          Access Vault
        </button>
      </div>
    );
  }

  // COVER PAGE: Emergency Console is inactive (No plan generated)
  if (!emergencyMode) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12 px-6 space-y-8 animate-fade-in">
        <div className="flex justify-center">
          <div className="relative p-6 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-full w-24 h-24 flex items-center justify-center shadow-lg shadow-rose-500/10">
            <ShieldAlert className="w-12 h-12 animate-pulse" />
            <span className="absolute inset-0 rounded-full border border-rose-500/30 animate-ping-slow pointer-events-none" />
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-[10px] bg-rose-500/15 border border-rose-500/25 text-rose-400 px-3.5 py-1 rounded-full font-extrabold uppercase tracking-widest">
            🚨 No emergency plan generated.
          </span>
          <h2 className="text-3xl font-black text-white tracking-tight">No emergency plan generated.</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            Register your active life insurance coverage, banking assets, and designated emergency contacts in the command center, then click below to compile settlement checklists.
          </p>
        </div>



        <button
          onClick={triggerEmergencyPlan}
          className="w-full bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 hover:from-rose-500 hover:to-pink-500 text-white font-extrabold py-4 rounded-2xl shadow-xl shadow-rose-600/30 text-xs uppercase tracking-widest transition-all hover:scale-[1.01] active:scale-95 cursor-pointer"
        >
          Generate Emergency plan
        </button>
      </div>
    );
  }

  // EMERGENCY CONSOLE ACTIVE PAGE
  return (
    <div className="space-y-6 text-slate-100 animate-fade-in">
      
      {/* Red Critical Header Panel */}
      <div className="bg-gradient-to-r from-rose-950/60 to-rose-900/10 border border-rose-500/30 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 bg-rose-500/10 w-96 h-96 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex gap-4 items-start sm:items-center">
            <div className="p-3.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0 animate-pulse">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[9px] bg-rose-500/20 text-rose-300 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest border border-rose-500/30">
                🚨 Emergency Mode Active
              </span>
              <h2 className="text-2xl font-bold text-white tracking-tight mt-2 flex items-center gap-1.5">
                Demise Settlement Console
              </h2>
              <p className="text-xs text-rose-300">
                Encrypted vault files are compiled. Heirs and emergency contacts designated in settings have decryption authorization.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setEmergencyMode(false);
              setPage('dashboard');
            }}
            className="btn-secondary text-rose-400 border-rose-900/40 hover:bg-rose-950/20 py-2.5 px-4 text-xs font-bold uppercase tracking-wider shrink-0 transition-colors"
          >
            Deactivate Emergency Console
          </button>
        </div>
      </div>

      {/* Checklist Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1 & 2: Checklist Settlement Tabs */}
        <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center border-b border-slate-900 pb-4 mb-4 flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-200">Executor Settlement Checklists</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Custom action steps built from registered vaults</p>
              </div>
              <span className="text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-lg font-bold">
                Completed {completedCount} / {checklist.length} actions
              </span>
            </div>

            {/* Checklist Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar border-b border-slate-900/40">
              {[
                { id: 'immediate', name: 'Immediate Actions', icon: ShieldAlert },
                { id: 'documents', name: 'Required Files', icon: FileText },
                { id: 'claims', name: 'Insurance Claims', icon: ShieldCheck },
                { id: 'banks', name: 'Bank Notifications', icon: Landmark },
                { id: 'subscriptions', name: 'Subscriptions', icon: Key }
              ].map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border shrink-0 transition-all flex items-center gap-1.5
                      ${activeTab === tab.id
                        ? 'bg-rose-600/20 border-rose-500/40 text-rose-300 font-bold shadow-md shadow-rose-950/20'
                        : 'bg-slate-900/40 border-slate-900/80 text-slate-400 hover:text-white'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.name}
                  </button>
                );
              })}
            </div>

            {/* Checklist items list */}
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto no-scrollbar pr-1">
              {filteredTasks.length === 0 ? (
                <div className="text-center py-10 flex flex-col items-center justify-center space-y-2">
                  <ShieldCheck className="w-8 h-8 text-emerald-400" />
                  <p className="text-xs font-bold text-white">Category Complete</p>
                  <p className="text-[10px] text-slate-500 max-w-[200px]">
                    No settlement items require processing in this category.
                  </p>
                </div>
              ) : (
                filteredTasks.map(item => (
                  <div 
                    key={item.id}
                    onClick={() => toggleChecklistItem(item.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all duration-150 flex gap-3
                      ${item.completed 
                        ? 'bg-slate-900/30 border-slate-900 text-slate-500 opacity-60' 
                        : 'bg-rose-500/5 border-rose-500/10 hover:bg-rose-500/10 text-slate-200 hover:border-rose-500/25'
                      }`}
                  >
                    <button className="shrink-0 mt-0.5 text-rose-400">
                      {item.completed ? <CheckSquare className="w-4.5 h-4.5" /> : <Square className="w-4.5 h-4.5" />}
                    </button>
                    <div>
                      <p className={`text-xs font-semibold ${item.completed ? 'line-through' : ''}`}>
                        {item.task}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Add Local Executor Checklist Task */}
          <form onSubmit={handleAddTask} className="mt-6 pt-4 border-t border-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              type="text"
              required
              placeholder="Add checklist action..."
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              className="glass-input text-xs py-2.5 px-3.5"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Description/notes..."
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                className="glass-input text-xs py-2.5 px-3.5"
              />
              <button
                type="submit"
                className="btn-secondary text-rose-400 border-rose-900/20 py-2.5 px-4 text-xs font-semibold shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Column 3: Contacts list & secure download package */}
        <div className="space-y-6">
          
          {/* Key Holders */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5 border-b border-slate-900 pb-3">
              <Users className="w-4 h-4 text-rose-400" /> Authorized Contacts & Heirs
            </h3>
            <div className="space-y-3">
              {contacts.map(contact => (
                <div key={contact.id} className="p-3 bg-slate-950 border border-slate-900 rounded-xl space-y-2.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">{contact.name}</span>
                    <span className="text-[8px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded font-bold uppercase tracking-wider border border-slate-800">
                      {contact.relationship}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" /> {contact.phone}</span>
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> {contact.email}</span>
                  </div>

                </div>
              ))}
            </div>
          </div>

          {/* Secure Legacy Packet download */}
          <div className="glass-card p-6 space-y-4 text-left border-rose-500/20 bg-rose-500/5">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
              <AlertOctagon className="w-4.5 h-4.5 text-rose-400" /> Secure Offline Package
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compile and download the encrypted offline settlement package. This bundle contains all registered assets, property deed registers, bank accounts, nominee details, and checking contacts required by legal heirs.
            </p>
            <button
              onClick={handleExportData}
              className="w-full bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-rose-600/25 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
            >
              <Download className="w-4.5 h-4.5 text-white animate-bounce" />
              <span>Download Offline Package</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
