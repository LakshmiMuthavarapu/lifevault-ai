import React from 'react';
import { 
  Gauge, 
  ShieldCheck, 
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  Info,
  FileText,
  FolderLock
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface SecurityScoreProps {
  setPage: (page: string) => void;
}

export const SecurityScore: React.FC<SecurityScoreProps> = ({ setPage }) => {
  const { securityReport, alerts, assets } = useApp();

  const isVaultEmpty = assets.length === 0;

  const getMetricLevel = (score: number) => {
    if (isVaultEmpty) {
      return { label: 'Not Calculated', color: 'text-slate-500 bg-slate-900 border-slate-800' };
    }
    if (score >= 80) return { label: 'Excellent Security', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25' };
    if (score >= 60) return { label: 'Moderate Guard', color: 'text-amber-400 bg-amber-500/10 border-amber-500/25' };
    return { label: 'Vulnerable Status', color: 'text-rose-400 bg-rose-500/10 border-rose-500/25' };
  };

  const level = getMetricLevel(securityReport.score);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Gauge className="w-6 h-6 text-brand-400" /> Family Security Score Audit
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          LifeVault AI reviews your complete portfolio to establish emergency coverage metrics.
        </p>
      </div>

      {/* Main Score Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core Gauge Card */}
        <div className="glass-card p-6 flex flex-col justify-between items-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 bg-brand-500/5 w-64 h-64 rounded-full blur-3xl pointer-events-none" />
          
          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border mb-4 ${level.color}`}>
            {level.label}
          </span>

          <div className="relative w-44 h-44 my-4 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90 absolute top-0 left-0" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                className="stroke-slate-900"
                strokeWidth="7"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                className={`transition-all duration-1000 ${
                  isVaultEmpty 
                    ? 'stroke-slate-800'
                    : securityReport.score >= 80 
                      ? 'stroke-emerald-500' 
                      : securityReport.score >= 60 
                        ? 'stroke-amber-500' 
                        : 'stroke-rose-500'
                }`}
                strokeWidth="7"
                fill="transparent"
                strokeDasharray="251.2"
                strokeDashoffset={isVaultEmpty ? 251.2 : 251.2 - (251.2 * securityReport.score) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="flex flex-col items-center justify-center z-10 p-2">
              {isVaultEmpty ? (
                <span className="text-xs font-bold text-slate-400 text-center leading-snug">Not Calculated Yet</span>
              ) : (
                <>
                  <span className="text-4xl font-extrabold text-white">{securityReport.score}</span>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">Audit Score</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-1.5 pt-4">
            <h4 className="text-xs font-bold text-slate-200">
              {isVaultEmpty ? 'Security rating: Pending' : `Security rating: ${securityReport.score}%`}
            </h4>
            <p className="text-[10px] text-slate-500 leading-normal max-w-[200px]">
              {isVaultEmpty ? 'Register policies and assets in the Digital Vault to compile score metrics.' : 'Resolve outstanding alerts to approach a maximum protection score of 100.'}
            </p>
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200 mb-6 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-brand-400" /> Scoring Breakdown Parameters
            </h3>

            <div className="space-y-5">
              
              {/* Savings sufficiency */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Savings Reserve Coverage (Target 6M)</span>
                  <span className="text-white">{isVaultEmpty ? '0' : securityReport.breakdown.savingsScore} / 20 pts</span>
                </div>
                <div className="w-full h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 transition-all duration-500" 
                    style={{ width: `${isVaultEmpty ? 0 : (securityReport.breakdown.savingsScore / 20) * 100}%` }} 
                  />
                </div>
                <p className="text-[9px] text-slate-500">Measures sufficiency of liquid cash against monthly EMIs and expense outputs.</p>
              </div>

              {/* Insurance sufficiency */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Life Insurance Cover (Target 10x Annual)</span>
                  <span className="text-white">{isVaultEmpty ? '0' : securityReport.breakdown.insuranceScore} / 20 pts</span>
                </div>
                <div className="w-full h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-500 transition-all duration-500" 
                    style={{ width: `${isVaultEmpty ? 0 : (securityReport.breakdown.insuranceScore / 20) * 100}%` }} 
                  />
                </div>
                <p className="text-[9px] text-slate-500">Evaluates term life policy face values against annual liabilities.</p>
              </div>

              {/* Nominee completeness */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Beneficiary Nominees Designation</span>
                  <span className="text-white">{isVaultEmpty ? '0' : securityReport.breakdown.nomineeScore} / 20 pts</span>
                </div>
                <div className="w-full h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-violet-500 transition-all duration-500" 
                    style={{ width: `${isVaultEmpty ? 0 : (securityReport.breakdown.nomineeScore / 20) * 100}%` }} 
                  />
                </div>
                <p className="text-[9px] text-slate-500">Audits percentage of bank accounts, properties, and indexes with assigned heirs.</p>
              </div>

              {/* Health & Contact */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Health Coverage & Emergency Contacts</span>
                  <span className="text-white">{isVaultEmpty ? '0' : securityReport.breakdown.healthScore} / 20 pts</span>
                </div>
                <div className="w-full h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-cyan-500 transition-all duration-500" 
                    style={{ width: `${isVaultEmpty ? 0 : (securityReport.breakdown.healthScore / 20) * 100}%` }} 
                  />
                </div>
                <p className="text-[9px] text-slate-500">Confirms designated emergency key holders and health insurances.</p>
              </div>

              {/* Document Completeness */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Vault Document Completeness</span>
                  <span className="text-white">{isVaultEmpty ? '0' : securityReport.breakdown.completenessScore} / 20 pts</span>
                </div>
                <div className="w-full h-2 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-amber-500 transition-all duration-500" 
                    style={{ width: `${isVaultEmpty ? 0 : (securityReport.breakdown.completenessScore / 20) * 100}%` }} 
                  />
                </div>
                <p className="text-[9px] text-slate-500">Measures the ratio of physical scanned documents corresponding to registered vault assets.</p>
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* Prioritized Recommendations Checklists */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-200">Prioritized Security Recommendations</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isVaultEmpty ? (
            <div className="col-span-2 glass-card p-8 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
              <FolderLock className="w-10 h-10 text-slate-700" />
              <p className="text-xs font-bold text-white">Security rating calculations require asset details.</p>
              <p className="text-[10px] text-slate-500 max-w-sm">
                Add files in the vault and savings information in the simulator to unlock custom AI continuity recommendations.
              </p>
              <button
                onClick={() => setPage('vault')}
                className="btn-primary py-2 px-4 text-xs font-semibold uppercase tracking-wider"
              >
                <span>Add First Asset</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : alerts.length === 0 ? (
            <div className="col-span-2 glass-card p-6 text-center text-slate-400">
              <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-xs font-bold text-white">Your portfolio security status is flawless!</p>
              <p className="text-[10px] text-slate-500 mt-1">All nominees, health plans, scans, and savings are in ideal parameters.</p>
            </div>
          ) : (
            alerts.map((alert) => {
              let icon = <Info className="w-4.5 h-4.5 text-blue-400 shrink-0 mt-0.5" />;
              let colorClasses = "bg-slate-900/40 border-slate-800 text-slate-300";
              
              if (alert.type === 'critical') {
                icon = <ShieldAlert className="w-4.5 h-4.5 text-rose-400 shrink-0 mt-0.5" />;
                colorClasses = "bg-rose-500/5 border-rose-500/20 text-rose-300";
              } else if (alert.type === 'warning') {
                icon = <AlertTriangle className="w-4.5 h-4.5 text-amber-400 shrink-0 mt-0.5" />;
                colorClasses = "bg-amber-500/5 border-amber-500/20 text-amber-300";
              }

              return (
                <div key={alert.id} className={`glass-card p-4 flex gap-3.5 justify-between items-start border ${colorClasses}`}>
                  <div className="flex gap-3">
                    {icon}
                    <div>
                      <p className="text-xs font-semibold leading-normal">{alert.message}</p>
                      <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-bold">
                        Category Gaps: {alert.field}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPage(alert.actionUrl === '/settings' ? 'settings' : alert.actionUrl.includes('vault') ? 'vault' : 'dashboard')}
                    className="btn-secondary py-1.5 px-3 text-[10px] font-bold shrink-0 uppercase tracking-wider"
                  >
                    <span>Resolve</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
