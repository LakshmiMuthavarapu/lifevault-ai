import React from 'react';
import { 
  FolderLock, 
  ShieldCheck, 
  BrainCircuit, 
  KeyRound, 
  Users, 
  ArrowRight, 
  HeartHandshake,
  Sparkles,
  Zap
} from 'lucide-react';

interface LandingProps {
  setPage: (page: string) => void;
}

export const Landing: React.FC<LandingProps> = ({ setPage }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-brand-500/30 overflow-x-hidden">
      {/* Landing Navbar */}
      <nav className="glass-nav border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-brand-500/20 text-brand-400">
              <FolderLock className="w-6 h-6" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-white flex items-center gap-1.5">
              LifeVault <span className="text-[10px] bg-brand-500/20 text-brand-400 px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5"><Sparkles className="w-2.5 h-2.5" /> AI</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setPage('auth')}
              className="text-sm font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button 
              onClick={() => setPage('auth')}
              className="bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm px-4.5 py-2 rounded-xl shadow-lg shadow-brand-500/20 hover:shadow-brand-500/30 transition-all duration-200"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-20 pb-28 text-center flex flex-col items-center relative">
        {/* Glow effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="inline-flex items-center gap-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-6 animate-pulse-slow">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The Future of Emergency Planning</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-white max-w-4xl tracking-tight leading-[1.1] mb-6">
          Protect your digital legacy. <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-brand-400 via-violet-400 to-indigo-400 bg-clip-text text-transparent">
            Secure your family's future.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed mb-10">
          LifeVault AI organizes your insurances, banking records, properties, and health plans in a highly secure digital vault, scanning document gaps and executing immediate action plans in emergencies.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button 
            onClick={() => setPage('auth')}
            className="w-full sm:w-auto bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold px-8 py-4 rounded-xl shadow-xl shadow-brand-500/20 hover:shadow-brand-500/35 transition-all duration-200 flex items-center justify-center gap-2 group"
          >
            <span>Open Your Secure Vault</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <button 
            onClick={() => {
              const element = document.getElementById('features');
              element?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full sm:w-auto bg-slate-900/60 border border-slate-800/80 hover:bg-slate-900 text-slate-300 font-semibold px-8 py-4 rounded-xl transition-all duration-200"
          >
            Explore AI Engine
          </button>
        </div>

        {/* Onboarding placeholder card */}
        <div className="mt-16 w-full max-w-5xl rounded-3xl border border-slate-800 bg-slate-900/15 p-6 shadow-2xl relative">
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent z-10" />
          <div className="h-64 sm:h-96 w-full bg-slate-950/80 rounded-2xl border border-slate-900 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="p-4 bg-brand-500/10 border border-brand-500/20 text-brand-400 rounded-full w-16 h-16 flex items-center justify-center shadow-lg shadow-brand-500/5 animate-pulse">
              <FolderLock className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">Your data will appear here after setup.</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-normal">
                Initialize your encrypted vault registry to view real-time security breakdowns, asset division, and settlement plans.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grids */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-24 border-t border-slate-900 relative">
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />

        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Designed for Absolute Continuity & Trust
          </h2>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            Protecting your assets isn't just about security; it's about making sure the right information reaches the right family members exactly when they need it most.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center mb-5">
              <FolderLock className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Digital Asset Vault</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Consolidate insurance policies, medical records, bank accounts, brokerage funds, home deeds, and active subscriptions in one vault.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-400 flex items-center justify-center mb-5">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">AI Document Analysis</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Upload PDF scans. Our AI instantly parses provider rows, tracks designated nominee designations, extracts values, and flags policy expiry alerts.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-5">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Risk Detection Gaps</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Get an interactive Security Score from 0 to 100 with automated notifications listing missing beneficiaries or gap coverage warnings.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center mb-5">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Emergency Mode Actions</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Provides heirs with step-by-step claims checklists, bank account transfer sheets, cloud subscriptions deactivators, and contact records.
            </p>
          </div>

          {/* Feature 5 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5">
              <KeyRound className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Dual Secure Access</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Define trusted heirs and attorney keyholders. Set inactivity conditions or verification checks to securely transfer decryption files.
            </p>
          </div>

          {/* Feature 6 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-5">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">AI Legacy Chat Assistant</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              An intelligent, privacy-first context agent ready to guide executors. It queries documents to tell them: "Where is the Seattle deed?".
            </p>
          </div>
        </div>
      </section>

      {/* Onboarding Roadmap Section */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-900 text-center">
        <h2 className="text-3xl font-extrabold text-white mb-3">Onboarding Roadmap</h2>
        <p className="text-slate-400 text-sm max-w-xl mx-auto mb-12">
          Secure everything in four simple steps. Your privacy is protected with zero cloud server logging.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-left">
          {/* Step 1 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 relative">
            <span className="absolute -top-3 left-6 bg-brand-600 text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
              Step 01
            </span>
            <h4 className="text-base font-bold text-white mt-3 mb-2">Upload Documents</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Upload PDF files in the Document Center. Our AI scans and extracts policy providers, values, and registries.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 relative">
            <span className="absolute -top-3 left-6 bg-brand-600 text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
              Step 02
            </span>
            <h4 className="text-base font-bold text-white mt-3 mb-2">Connect Insurances</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Register life, health, auto, and medical policies in the vault to ensure your family remains fully protected.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 relative">
            <span className="absolute -top-3 left-6 bg-brand-600 text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
              Step 03
            </span>
            <h4 className="text-base font-bold text-white mt-3 mb-2">Add Financial Info</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Link checking balances, properties, stocks, and liabilities in the Future Projections Simulator to audit continuity.
            </p>
          </div>

          {/* Step 4 */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 relative">
            <span className="absolute -top-3 left-6 bg-brand-600 text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
              Step 04
            </span>
            <h4 className="text-base font-bold text-white mt-3 mb-2">Calibrate Gaps</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Examine the Family Security score, designate trusted emergency keyholder contacts, and download offline plan packages.
            </p>
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <button 
            onClick={() => setPage('auth')}
            className="btn-primary py-3.5 px-8 font-bold text-sm"
          >
            <span>Initialize Secure Vault</span>
            <ArrowRight className="w-4.5 h-4.5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950 py-10 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FolderLock className="w-5 h-5 text-brand-500" />
            <span className="font-bold text-slate-300">LifeVault AI &copy; 2026</span>
          </div>
          <div className="flex items-center gap-5 text-slate-400">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Security Cryptography Sheet</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
