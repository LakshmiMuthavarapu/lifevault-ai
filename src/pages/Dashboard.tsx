import React, { useState, useEffect } from 'react';
import { 
  FolderLock, 
  Plus, 
  FileText, 
  TrendingDown, 
  MessageSquareCode,
  ShieldCheck,
  Wallet,
  Activity,
  Zap,
  Award,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Clock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { aiEngine } from '../lib/aiEngine';
import type { FamilyReadinessReport } from '../lib/aiEngine';
import { formatCurrency, convertCurrency, formatShortValue } from '../lib/currency';
import { api } from '../lib/api';

interface DashboardProps {
  setPage: (page: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ setPage }) => {
  const { assets, assetsError, user, contacts, documents, prefCurrency, simulatorInput } = useApp();
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [readinessReportData, setReadinessReportData] = useState<FamilyReadinessReport | null>(null);
  const [aiInsights, setAiInsights] = useState<{ strengths: string[], risks: string[], recommendations: string[], guidance: string[] } | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  // Auto-sync the readiness report whenever underlying data changes
  useEffect(() => {
    const res = aiEngine.calculateFamilyReadiness(assets, contacts, documents);
    setReadinessReportData(res);
  }, [assets, contacts, documents]);

  useEffect(() => {
    if (assets.length === 0 && contacts.length === 0 && documents.length === 0) {
      setAiInsights(null);
      return;
    }
    setLoadingInsights(true);
    const context = { assets, contacts, documents, simulatorInput, prefCurrency };
    api.generateInsights(context)
      .then(res => {
        setAiInsights(res);
      })
      .catch(err => {
        console.error("Failed to generate Llama 3 insights:", err);
      })
      .finally(() => {
        setLoadingInsights(false);
      });
  }, [assets, contacts, documents, simulatorInput, prefCurrency]);

  const strengthsToDisplay = aiInsights?.strengths || readinessReportData?.strengths || [];
  const risksToDisplay = aiInsights?.risks || readinessReportData?.risks || [];
  const recommendationsToDisplay = aiInsights?.recommendations || readinessReportData?.recommendations || [];
  const guidanceToDisplay = aiInsights?.guidance || readinessReportData?.emergencyGuidance || [];

  // Onboarding checklist conditions
  const stepUploadDone = documents.length > 0;
  const stepInsuranceDone = assets.some(a => a.category === 'insurance');
  const stepAssetsDone = assets.some(a => ['bank', 'investment', 'property'].includes(a.category));

  const getDisplayCurrency = () => {
    if (assets.length > 0) {
      const firstCurrency = assets[0].currency_code || 'USD';
      const isConsistent = assets.every(a => (a.currency_code || 'USD') === firstCurrency);
      if (isConsistent) return firstCurrency;
    }
    return prefCurrency;
  };

  const vaultCurrency = getDisplayCurrency();

  // Compute category stats
  const getCategoryStats = (category: string) => {
    const list = assets.filter(a => a.category === category);
    const count = list.length;
    const value = list.reduce((sum, item) => {
      const originalAmount = item.valuation_amount !== undefined ? item.valuation_amount : item.value;
      const originalCurrency = item.currency_code || 'USD';
      const convertedAmount = convertCurrency(originalAmount, originalCurrency, vaultCurrency);
      return sum + convertedAmount;
    }, 0);
    return { count, value };
  };

  const isVaultEmpty = assets.length === 0;

  // Financial statistics — ALL categories
  const bankStats = getCategoryStats('bank');
  const investmentStats = getCategoryStats('investment');
  const propertyStats = getCategoryStats('property');
  const loanStats = getCategoryStats('loan');
  const insuranceStats = getCategoryStats('insurance');
  const subscriptionStats = getCategoryStats('subscription');
  const medicalStats = getCategoryStats('medical');

  // Total vault value = all positive assets (excluding loans)
  const totalAssetsValue = bankStats.value + investmentStats.value + propertyStats.value
    + insuranceStats.value + subscriptionStats.value + medicalStats.value;
  const loanBurdenValue = Math.abs(loanStats.value);
  const activeInsuranceCount = insuranceStats.count;

  // All asset categories for donut chart (show any with value > 0)
  const assetCategories = [
    { id: 'bank',         name: 'Bank Accounts',    value: bankStats.value,         stroke: 'stroke-emerald-500', hoverStroke: 'stroke-emerald-400', text: 'text-emerald-400' },
    { id: 'investment',   name: 'Investments',       value: investmentStats.value,   stroke: 'stroke-cyan-500',    hoverStroke: 'stroke-cyan-400',    text: 'text-cyan-400'    },
    { id: 'property',     name: 'Properties',        value: propertyStats.value,     stroke: 'stroke-violet-500',  hoverStroke: 'stroke-violet-400',  text: 'text-violet-400'  },
    { id: 'insurance',    name: 'Insurance',          value: insuranceStats.value,    stroke: 'stroke-amber-500',   hoverStroke: 'stroke-amber-400',   text: 'text-amber-400'   },
    { id: 'subscription', name: 'Subscriptions',     value: subscriptionStats.value, stroke: 'stroke-pink-500',    hoverStroke: 'stroke-pink-400',    text: 'text-pink-400'    },
    { id: 'medical',      name: 'Medical',            value: medicalStats.value,      stroke: 'stroke-teal-500',    hoverStroke: 'stroke-teal-400',    text: 'text-teal-400'    },
  ].filter(c => c.value > 0);

  // Calculate percentages and start/end percentages for donut SVG
  let cumulativePercent = 0;
  const donutSlices = assetCategories.map(slice => {
    const percent = slice.value / (totalAssetsValue || 1);
    const startPercent = cumulativePercent;
    cumulativePercent += percent;
    return { ...slice, percent, startPercent };
  });


  // Life insurance face cover vs mortgage loan comparison variables
  const lifeInsuranceCover = assets
    .filter(a => a.category === 'insurance' && (
      a.name.toLowerCase().includes('life') ||
      a.name.toLowerCase().includes('term') ||
      a.name.toLowerCase().includes('lic') ||
      a.name.toLowerCase().includes('endowment') ||
      a.name.toLowerCase().includes('wholelife') ||
      a.name.toLowerCase().includes('whole life') ||
      a.name.toLowerCase().includes('death')
    ))
    .reduce((sum, current) => {
      const originalAmount = current.valuation_amount !== undefined ? current.valuation_amount : current.value;
      const originalCurrency = current.currency_code || 'USD';
      const convertedAmount = convertCurrency(originalAmount, originalCurrency, vaultCurrency);
      return sum + convertedAmount;
    }, 0);

  const coverageRatio = lifeInsuranceCover > 0 
    ? Math.min(100, (lifeInsuranceCover / (loanBurdenValue || 1)) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      
      {/* Top Banner Greeting */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-gradient-to-r from-slate-900 via-brand-950/20 to-slate-900 border border-slate-800/80 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 bg-brand-500/10 w-96 h-96 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-brand-500/15 border border-brand-500/20 text-brand-400 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
              System Online
            </span>
            <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2.5 py-0.5 rounded-full font-semibold">
              AES-256 Multi-Key Sync
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-2">
            Command Center: {user?.name || 'My Secure Vault'}
          </h2>
          <p className="text-xs text-slate-400">
            Emergency vault configurations and diagnostic security metrics are fully compiled.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button 
            onClick={() => setPage('upload')}
            className="btn-primary py-2.5 px-4 text-xs font-semibold animate-glow"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Document</span>
          </button>
          <button 
            onClick={() => setPage('chat')}
            className="btn-secondary py-2.5 px-4 text-xs font-semibold border-slate-800 bg-slate-900/60"
          >
            <MessageSquareCode className="w-4 h-4 text-brand-400" />
            <span>Ask AI</span>
          </button>
        </div>
      </div>

      {/* Backend API Error Banner */}
      {assetsError && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-start gap-3 shadow-sm animate-fade-in">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-red-300">Backend Connection Error</h3>
            <p className="text-xs text-red-400/80 mt-1">
              {assetsError}. Your dashboard cannot load assets. Please ensure the backend Node.js server is running and configured correctly.
            </p>
          </div>
        </div>
      )}

      {/* Getting Started Onboarding Sequence (if vault is empty) */}
      {isVaultEmpty && (
        <div className="bg-gradient-to-r from-brand-950/25 via-slate-900/40 to-slate-950 border border-brand-500/15 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 bg-brand-500/5 w-64 h-64 rounded-full blur-3xl pointer-events-none" />
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5 mb-2">
            <Zap className="w-4.5 h-4.5 text-brand-400" /> Getting Started: Build Your Contingency Legacy
          </h3>
          <p className="text-xs text-slate-400 max-w-2xl mb-6 leading-relaxed">
            Welcome! Set up your secure emergency planning vault in three steps. Complete these actions to build your digital asset database.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div 
              onClick={() => setPage('upload')}
              className={`glass-card p-4 cursor-pointer text-left flex flex-col justify-between border-slate-800/80 bg-slate-900/30 transition-all duration-200 hover:border-brand-500/30 ${
                stepUploadDone ? 'opacity-80 border-emerald-500/20 bg-emerald-950/5' : ''
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg w-max ${stepUploadDone ? 'bg-emerald-500/15 text-emerald-400' : 'bg-brand-500/10 text-brand-400'}`}>
                  <FileText className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  stepUploadDone ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500 border border-slate-700'
                }`}>
                  {stepUploadDone ? 'Completed' : 'Pending'}
                </span>
              </div>
              <div>
                <h4 className={`text-xs font-bold text-white mb-1.5 ${stepUploadDone ? 'line-through text-slate-400' : ''}`}>
                  {stepUploadDone ? '☑' : '□'} Upload first document
                </h4>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Drop PDF policies or deeds. Our AI parses and logs provider fields instantly.
                </p>
              </div>
            </div>

            <div 
              onClick={() => setPage('vault')}
              className={`glass-card p-4 cursor-pointer text-left flex flex-col justify-between border-slate-800/80 bg-slate-900/30 transition-all duration-200 hover:border-brand-500/30 ${
                stepInsuranceDone ? 'opacity-80 border-emerald-500/20 bg-emerald-950/5' : ''
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg w-max ${stepInsuranceDone ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  stepInsuranceDone ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500 border border-slate-700'
                }`}>
                  {stepInsuranceDone ? 'Completed' : 'Pending'}
                </span>
              </div>
              <div>
                <h4 className={`text-xs font-bold text-white mb-1.5 ${stepInsuranceDone ? 'line-through text-slate-400' : ''}`}>
                  {stepInsuranceDone ? '☑' : '□'} Add insurance information
                </h4>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Register term life, health, auto, and medical policies with designated nominees.
                </p>
              </div>
            </div>

            <div 
              onClick={() => setPage('vault')}
              className={`glass-card p-4 cursor-pointer text-left flex flex-col justify-between border-slate-800/80 bg-slate-900/30 transition-all duration-200 hover:border-brand-500/30 ${
                stepAssetsDone ? 'opacity-80 border-emerald-500/20 bg-emerald-950/5' : ''
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg w-max ${stepAssetsDone ? 'bg-emerald-500/15 text-emerald-400' : 'bg-indigo-500/10 text-indigo-400'}`}>
                  <Wallet className="w-4 h-4 text-cyan-400" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  stepAssetsDone ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500 border border-slate-700'
                }`}>
                  {stepAssetsDone ? 'Completed' : 'Pending'}
                </span>
              </div>
              <div>
                <h4 className={`text-xs font-bold text-white mb-1.5 ${stepAssetsDone ? 'line-through text-slate-400' : ''}`}>
                  {stepAssetsDone ? '☑' : '□'} Add assets
                </h4>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Add banking balances, properties, stocks, and positive holdings to your vault.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State Cards Row (if vault is empty) */}
      {isVaultEmpty && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 text-center flex flex-col items-center justify-center space-y-3 border-slate-800 bg-slate-900/10">
            <div className="p-3 bg-slate-950/60 text-slate-500 rounded-2xl">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-300">Documents Vault</h4>
              <p className="text-[11px] text-slate-500 mt-1">No documents uploaded yet.</p>
            </div>
            <button 
              onClick={() => setPage('upload')}
              className="text-[10px] text-brand-400 font-bold hover:underline"
            >
              Upload Document &rarr;
            </button>
          </div>

          <div className="glass-card p-6 text-center flex flex-col items-center justify-center space-y-3 border-slate-800 bg-slate-900/10">
            <div className="p-3 bg-slate-950/60 text-slate-500 rounded-2xl">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-300">Insurance Policies</h4>
              <p className="text-[11px] text-slate-500 mt-1">No insurance information available.</p>
            </div>
            <button 
              onClick={() => setPage('vault')}
              className="text-[10px] text-emerald-400 font-bold hover:underline"
            >
              Add Insurance &rarr;
            </button>
          </div>

          <div className="glass-card p-6 text-center flex flex-col items-center justify-center space-y-3 border-slate-800 bg-slate-900/10">
            <div className="p-3 bg-slate-950/60 text-slate-500 rounded-2xl">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-300">Financial Holdings</h4>
              <p className="text-[11px] text-slate-500 mt-1">No financial information available.</p>
            </div>
            <button 
              onClick={() => setPage('vault')}
              className="text-[10px] text-cyan-400 font-bold hover:underline"
            >
              Add Assets &rarr;
            </button>
          </div>
        </div>
      )}

      {/* KPI Stats Row (3 Columns Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* KPI 2: Active Insurances */}
        <div className="glass-card p-4 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Active Policies</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-white tracking-tight">{activeInsuranceCount}</span>
          </div>
          <p className="mt-2.5 text-[10px] text-slate-500 leading-none">
            {lifeInsuranceCover > 0 ? `${formatShortValue(lifeInsuranceCover, vaultCurrency)} Life Cover` : 'No life cover active'}
          </p>
        </div>

        {/* KPI 3: Total Assets */}
        <div className="glass-card p-4 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Total Assets</span>
            <Wallet className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {totalAssetsValue === 0 ? '0' : formatCurrency(totalAssetsValue, vaultCurrency)}
            </span>
          </div>
          <p className="mt-2.5 text-[10px] text-emerald-400 font-semibold leading-none flex items-center gap-0.5">
            <span>All Vault Holdings</span>
          </p>
        </div>

        {/* KPI 4: Loan Burden */}
        <div className="glass-card p-4 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Debt Liabilities</span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {loanBurdenValue === 0 ? '0' : formatCurrency(loanBurdenValue, vaultCurrency)}
            </span>
          </div>
          <p className={`mt-2.5 text-[10px] leading-none font-medium ${loanBurdenValue > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
            {loanBurdenValue > 0 ? 'Active monthly EMIs' : 'No outstanding loans'}
          </p>
        </div>

      </div>

      {/* Vault Completeness + Emergency Readiness + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Vault Completeness */}
        {(() => {
          const steps = [
            { label: 'Document uploaded', done: documents.length > 0 },
            { label: 'Asset registered', done: assets.length > 0 },
            { label: 'Insurance active', done: assets.some(a => a.category === 'insurance') },
            { label: 'Emergency contact', done: contacts.length > 0 },
          ];
          const score = Math.round((steps.filter(s => s.done).length / steps.length) * 100);
          const dashOffset = 157 - (157 * score) / 100;
          return (
            <div className="glass-card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-400" /> Vault Completeness
                </h3>
              </div>
              <div className="flex items-center gap-5">
                <div className="relative w-20 h-20 shrink-0">
                  <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
                    <circle cx="30" cy="30" r="25" className="stroke-slate-800" strokeWidth="7" fill="none" />
                    <circle
                      cx="30" cy="30" r="25"
                      stroke="url(#cpGrad)"
                      strokeWidth="7"
                      fill="none"
                      strokeDasharray="157"
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      className="transition-all duration-700"
                    />
                    <defs>
                      <linearGradient id="cpGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#22d3ee" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-extrabold text-white leading-none">{score}%</span>
                  </div>
                </div>
                <div className="space-y-2 flex-1">
                  {steps.map(s => (
                    <div key={s.label} className="flex items-center gap-2 text-[10px]">
                      <span className={s.done ? 'text-emerald-400' : 'text-slate-700'}>●</span>
                      <span className={s.done ? 'text-slate-300' : 'text-slate-600 line-through'}>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Emergency Readiness */}
        {readinessReportData && (() => {
          const score = readinessReportData.score;
          const dashOffset = 157 - (157 * score) / 100;
          const color = score >= 75 ? '#34d399' : score >= 40 ? '#fbbf24' : '#f87171';
          return (
            <div className="glass-card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Emergency Readiness
                </h3>
              </div>
              <div className="flex items-center gap-5">
                <div className="relative w-20 h-20 shrink-0">
                  <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
                    <circle cx="30" cy="30" r="25" className="stroke-slate-800" strokeWidth="7" fill="none" />
                    <circle
                      cx="30" cy="30" r="25"
                      stroke={color}
                      strokeWidth="7"
                      fill="none"
                      strokeDasharray="157"
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-extrabold text-white leading-none">{score}</span>
                    <span className="text-[8px] text-slate-500 font-semibold">/100</span>
                  </div>
                </div>
                <div className="space-y-2 flex-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Contacts</span>
                    <span className="font-bold" style={{ color }}>{readinessReportData.breakdown.contactsScore}/35</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Insurance</span>
                    <span className="font-bold" style={{ color }}>{readinessReportData.breakdown.insuranceScore}/30</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Documents</span>
                    <span className="font-bold" style={{ color }}>{readinessReportData.breakdown.documentsScore}/35</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Recent Activity */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-400" /> Recent Activity
          </h3>
          <div className="space-y-2 overflow-y-auto max-h-36 no-scrollbar">
            {[...documents].slice(-5).reverse().map(doc => (
              <div key={doc.id} className="flex items-center gap-2.5 text-[10px]">
                <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span className="text-slate-300 truncate flex-1">{doc.fileName}</span>
                <span className="text-slate-600 shrink-0">{doc.category}</span>
              </div>
            ))}
            {[...assets].slice(-3).reverse().map(asset => (
              <div key={asset.id} className="flex items-center gap-2.5 text-[10px]">
                <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-slate-300 truncate flex-1">{asset.name}</span>
                <span className="text-slate-600 shrink-0">{asset.category}</span>
              </div>
            ))}
            {documents.length === 0 && assets.length === 0 && (
              <p className="text-[10px] text-slate-600 italic py-2">No recent activity yet.</p>
            )}
          </div>
        </div>

      </div>

      {/* Main Grid: Charts & Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1 & 2: Interactive SVG Charts & Analytics */}
        <div className="lg:col-span-3 glass-card p-6 flex flex-col justify-between space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-400" /> Financial Preparedness Analytics
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Structural distribution of positive holdings and debt-coverage metrics
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center py-4">
            
            {/* Subpanel A: Asset Allocation Donut Chart */}
            <div className="flex flex-col items-center text-center space-y-4 justify-center h-full min-h-[220px]">
              {isVaultEmpty ? (
                <div className="flex flex-col items-center justify-center space-y-2 py-6">
                  <FolderLock className="w-10 h-10 text-slate-800" />
                  <h4 className="text-xs font-bold text-slate-400">No Holdings Registered</h4>
                  <p className="text-[10px] text-slate-500 max-w-[200px] leading-normal">
                    Link checking accounts, stocks, or properties in the Digital Vault to construct charts.
                  </p>
                </div>
              ) : (
                <>
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        className="stroke-slate-900"
                        strokeWidth="12"
                        fill="transparent"
                      />
                      {donutSlices.map((slice, idx) => (
                        <circle
                          key={idx}
                          cx="50"
                          cy="50"
                          r="40"
                          className={`transition-all duration-300 cursor-pointer ${
                            hoveredSlice === slice.id ? slice.hoverStroke : slice.stroke
                          }`}
                          strokeWidth="12"
                          fill="transparent"
                          strokeDasharray="251.2"
                          strokeDashoffset={251.2 - (251.2 * slice.percent)}
                          transform={`rotate(${slice.startPercent * 360} 50 50)`}
                          onMouseEnter={() => setHoveredSlice(slice.id)}
                          onMouseLeave={() => setHoveredSlice(null)}
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-black text-white">
                        {formatShortValue(totalAssetsValue, vaultCurrency)}
                      </span>
                      <span className="text-[8px] text-slate-500 uppercase font-bold tracking-widest mt-0.5">
                        Assets
                      </span>
                    </div>
                  </div>

                  {/* Chart Legend */}
                  <div className="flex flex-wrap gap-3 justify-center">
                    {donutSlices.map(slice => (
                      <div 
                        key={slice.id} 
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border border-transparent transition-all
                          ${hoveredSlice === slice.id ? 'bg-slate-800 border-slate-700' : 'bg-transparent'}`}
                        onMouseEnter={() => setHoveredSlice(slice.id)}
                        onMouseLeave={() => setHoveredSlice(null)}
                      >
                        <span className={`w-2 h-2 rounded-full ${slice.text} bg-current`} />
                        <span className="text-slate-300">{slice.name}</span>
                        <span className="text-slate-500 font-mono">({(slice.percent * 100).toFixed(0)}%)</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Subpanel B: Debt Liability Coverage Ratio */}
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold text-slate-300">Liability Coverage Index</h4>
                <p className="text-[10px] text-slate-500 leading-normal mt-0.5">
                  Protects heirs from loan burdens. Compares Term Life payouts against aggregate outstanding debt.
                </p>
              </div>

              {isVaultEmpty ? (
                <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl text-[10px] leading-relaxed text-slate-500 text-center">
                  Register life insurance policies and outstanding mortgages/debts to analyze coverage ratios.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Insurance Progress bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline text-[10px]">
                      <span className="text-slate-400 font-medium">Life Insurance Coverage</span>
                      <span className="text-indigo-400 font-mono font-bold">{formatCurrency(lifeInsuranceCover, vaultCurrency)}</span>
                    </div>
                    <div className="flex justify-between items-baseline text-[10px]">
                      <span className="text-slate-400 font-medium">Outstanding Loans (Debt)</span>
                      <span className="text-rose-400 font-mono font-bold">{formatCurrency(loanBurdenValue, vaultCurrency)}</span>
                    </div>
                    
                    {/* Visual Comparison Bar */}
                    <div className="w-full h-3 bg-slate-950 border border-slate-900 rounded-full overflow-hidden relative">
                      <div 
                        className={`h-full transition-all duration-700 ${
                          coverageRatio >= 100 
                            ? 'bg-gradient-to-r from-indigo-500 to-emerald-500' 
                            : coverageRatio >= 50 
                              ? 'bg-gradient-to-r from-indigo-500 to-amber-500' 
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${coverageRatio}%` }}
                      />
                    </div>

                    {/* Ratio descriptor */}
                    <div className="flex justify-between text-[9px] font-bold text-slate-500">
                      <span>0% COVERED</span>
                      <span className={`${coverageRatio >= 100 ? 'text-emerald-400' : coverageRatio >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {loanBurdenValue === 0 
                          ? '100% COVERED (NO LOANS)' 
                          : `${coverageRatio.toFixed(0)}% COVERED`
                        }
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950/60 border border-slate-900 rounded-xl text-[10px] leading-relaxed text-slate-400">
                    {loanBurdenValue === 0 ? (
                      <span className="text-emerald-400 font-semibold">✨ Excellent: You have no loan liabilities. Family inheritances are secure.</span>
                    ) : coverageRatio >= 100 ? (
                      <span className="text-emerald-400 font-semibold">✨ Secure: Life insurance covers 100%+ of mortgage debt. Heirs will not inherit liability.</span>
                    ) : (
                      <span className="text-rose-400 font-semibold">⚠️ Alert: Life insurance covers only {coverageRatio.toFixed(0)}% of debts. Family is exposed to foreclosure risk in emergency scenarios.</span>
                    )}
                  </div>
                </div>
              )}
            </div>

           </div>        </div>

        {/* Family Readiness Report Card */}
        <div className="lg:col-span-3 glass-card p-6 flex flex-col justify-between space-y-6 relative overflow-hidden">
          {/* Decorative background gradients */}
          <div className="absolute top-0 right-0 bg-brand-500/5 w-64 h-64 rounded-full blur-3xl pointer-events-none" />
          
          <div>
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Award className="w-5 h-5 text-brand-400" /> Family Readiness Report
              </h3>
              {readinessReportData && (
                <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2.5 py-0.5 rounded-full font-semibold">
                  Diagnostics Compiled
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Holistic preparedness score and checklist evaluation based on your vault contents.
            </p>
          </div>

          {/* Content States */}
          {/* The empty state requiring manual generation has been removed to allow auto-generation */}

          {readinessReportData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                {/* Left Column: Circular gauge (0-100) */}
                <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-6 bg-slate-950/40 rounded-2xl border border-slate-900/60 min-h-[220px]">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    {/* SVG Circular Gauge */}
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      {/* Background Ring */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        className="stroke-slate-900"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      {/* Score Indicator Ring */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        className={`transition-all duration-1000 ${
                          readinessReportData.score >= 80 
                            ? 'stroke-emerald-500' 
                            : readinessReportData.score >= 50 
                              ? 'stroke-amber-500' 
                              : 'stroke-rose-500'
                        }`}
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray="251.2"
                        strokeDashoffset={251.2 - (251.2 * readinessReportData.score) / 100}
                      />
                    </svg>
                    {/* Score text in center */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-extrabold text-white">
                        {readinessReportData.score}
                      </span>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                        Readiness Score
                      </span>
                    </div>
                  </div>
                  
                  {/* Status Rating text */}
                  <div className="mt-4">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                      readinessReportData.score >= 80 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : readinessReportData.score >= 50 
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {readinessReportData.score >= 80 ? 'Fully Prepared' : readinessReportData.score >= 50 ? 'Moderate Risks' : 'Critical Action Needed'}
                    </span>
                  </div>
                </div>

                {/* Right Column: Breakdown (Strengths, Risks, Recommendations, Medical) */}
                <div className="md:col-span-8 flex flex-col justify-between space-y-4">
                  
                  {/* Status Grid: Financial & Healthcare */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    {/* Financial Status Container */}
                    <div className="p-4 bg-slate-900/30 rounded-xl border border-slate-900 flex flex-col space-y-3">
                      <h4 className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                        <Wallet className="w-4 h-4" /> Financial Status
                      </h4>
                      <ul className="space-y-2">
                        <li className="text-xs text-slate-300 flex items-center gap-2">
                          <span className={readinessReportData.financialStatus.insuranceAvailable ? 'text-emerald-400' : 'text-slate-600'}>
                            {readinessReportData.financialStatus.insuranceAvailable ? '✓' : '✗'}
                          </span>
                          <span>Insurance Available</span>
                        </li>
                        <li className="text-xs text-slate-300 flex items-center gap-2">
                          <span className={readinessReportData.financialStatus.assetsRegistered ? 'text-emerald-400' : 'text-slate-600'}>
                            {readinessReportData.financialStatus.assetsRegistered ? '✓' : '✗'}
                          </span>
                          <span>Assets Documented</span>
                        </li>
                        <li className="text-xs text-slate-300 flex items-center gap-2">
                          <span className={readinessReportData.financialStatus.loansTracked ? 'text-emerald-400' : 'text-slate-600'}>
                            {readinessReportData.financialStatus.loansTracked ? '✓' : '✗'}
                          </span>
                          <span>Loans Tracked</span>
                        </li>
                      </ul>
                    </div>

                    {/* Healthcare Status Container */}
                    <div className="p-4 bg-slate-900/30 rounded-xl border border-slate-900 flex flex-col space-y-3">
                      <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                        <Activity className="w-4 h-4" /> Healthcare Status
                      </h4>
                      <ul className="space-y-2">
                        <li className="text-xs text-slate-300 flex items-center gap-2">
                          <span className={readinessReportData.healthcareStatus.medicalRecordsAvailable ? 'text-emerald-400' : 'text-rose-400'}>
                            {readinessReportData.healthcareStatus.medicalRecordsAvailable ? '✓' : '✗'}
                          </span>
                          <span>Medical Records Available</span>
                        </li>
                        <li className="text-xs text-slate-300 flex items-center gap-2">
                          <span className={readinessReportData.healthcareStatus.doctorInformationAvailable ? 'text-emerald-400' : 'text-rose-400'}>
                            {readinessReportData.healthcareStatus.doctorInformationAvailable ? '✓' : '✗'}
                          </span>
                          <span>Doctor Information Available</span>
                        </li>
                        <li className="text-xs text-slate-300 flex items-center gap-2">
                          <span className={readinessReportData.healthcareStatus.healthInsuranceAvailable ? 'text-emerald-400' : 'text-rose-400'}>
                            {readinessReportData.healthcareStatus.healthInsuranceAvailable ? '✓' : '✗'}
                          </span>
                          <span>Health Insurance Available</span>
                        </li>
                      </ul>
                    </div>

                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    {/* Strengths Container */}
                    <div className="p-4 bg-slate-900/30 rounded-xl border border-slate-900 flex flex-col space-y-3">
                      <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Strengths
                      </h4>
                      {strengthsToDisplay.length > 0 ? (
                        <ul className="space-y-2">
                          {strengthsToDisplay.map((str: string, index: number) => (
                            <li key={index} className="text-xs text-slate-300 flex items-start gap-2">
                              <span className="text-emerald-400 font-bold mt-0.5">•</span>
                              <span>{str}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[10px] text-slate-500 italic">No current checklist strengths active.</p>
                      )}
                    </div>

                    {/* Risks Container */}
                    <div className="p-4 bg-slate-900/30 rounded-xl border border-slate-900 flex flex-col space-y-3">
                      <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" /> Risks
                      </h4>
                      {risksToDisplay.length > 0 ? (
                        <ul className="space-y-2">
                          {risksToDisplay.map((risk: string, index: number) => (
                            <li key={index} className="text-xs text-slate-300 flex items-start gap-2">
                              <span className="text-rose-400 font-bold mt-0.5">•</span>
                              <span>{risk}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[10px] text-emerald-400 font-semibold italic flex items-center gap-1">
                          ✨ No high priority risks detected!
                        </p>
                      )}
                    </div>

                  </div>

                  {/* Medical Profile Summary (if any documents uploaded) */}
                  {readinessReportData.healthcareStatus.medicalProfile && (readinessReportData.healthcareStatus.medicalProfile.diseases.length > 0 || readinessReportData.healthcareStatus.medicalProfile.doctorNames.length > 0) && (
                    <div className="p-4 bg-slate-900/30 rounded-xl border border-slate-900 flex flex-col space-y-3">
                      <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                        <FileText className="w-4 h-4 text-emerald-400" /> Extracted Medical Profile
                      </h4>
                      <div className="flex flex-wrap gap-4 text-xs">
                        {readinessReportData.healthcareStatus.medicalProfile.diseases.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Conditions:</span>
                            <div className="flex flex-wrap gap-1">
                              {readinessReportData.healthcareStatus.medicalProfile.diseases.map((d: string, i: number) => (
                                <span key={i} className="bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full font-medium border border-rose-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {readinessReportData.healthcareStatus.medicalProfile.doctorNames.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Doctors:</span>
                            <div className="flex flex-wrap gap-1">
                              {readinessReportData.healthcareStatus.medicalProfile.doctorNames.map((d: string, i: number) => (
                                <span key={i} className="bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full font-medium border border-indigo-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {readinessReportData.healthcareStatus.medicalProfile.hospitalNames.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Hospitals:</span>
                            <div className="flex flex-wrap gap-1">
                              {readinessReportData.healthcareStatus.medicalProfile.hospitalNames.map((d: string, i: number) => (
                                <span key={i} className="bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full font-medium border border-cyan-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {readinessReportData.healthcareStatus.medicalProfile.medications.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Medications:</span>
                            <div className="flex flex-wrap gap-1">
                              {readinessReportData.healthcareStatus.medicalProfile.medications.map((d: string, i: number) => (
                                <span key={i} className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-medium border border-emerald-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Recommendations Section */}
                  <div className="p-4 bg-brand-950/10 rounded-xl border border-brand-500/10 flex flex-col space-y-3">
                    <h4 className="text-xs font-bold text-brand-400 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4" /> Action Recommendations
                    </h4>
                    {recommendationsToDisplay.length > 0 ? (
                      <ul className="space-y-2">
                        {recommendationsToDisplay.map((rec: string, index: number) => (
                          <li key={index} className="text-xs text-slate-300 flex items-start gap-2">
                            <span className="text-brand-400 font-bold mt-0.5">&rarr;</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[10px] text-emerald-400 font-bold italic">
                        Outstanding job! All digital contingencies are perfectly configured.
                      </p>
                    )}
                  </div>

                  {/* Emergency Guidance Section */}
                  <div className="p-4 bg-rose-950/10 rounded-xl border border-rose-500/20 flex flex-col space-y-3">
                    <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> Medical Emergency Guidance
                    </h4>
                    {guidanceToDisplay.length > 0 ? (
                      <ul className="space-y-2">
                        {guidanceToDisplay.map((rec: string, index: number) => (
                          <li key={index} className="text-xs text-slate-300 flex items-start gap-2">
                            <span className="text-rose-400 font-bold mt-0.5">&bull;</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[10px] text-slate-500 italic">
                        No medical guidance available.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Auto-synced diagnostics */}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
