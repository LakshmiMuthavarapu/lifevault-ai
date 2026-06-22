import React, { useState, useEffect } from 'react';
import { 
  LineChart as LineChartIcon, 
  TrendingDown,
  Lightbulb,
  ShieldCheck,
  Clock,
  Coins,
  Activity,
  User
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { aiEngine } from '../lib/aiEngine';
import { formatCurrency, convertCurrency } from '../lib/currency';

export const Simulator: React.FC = () => {
  const { simulatorInput, saveSimulator, assets, prefCurrency } = useApp();

  const getDisplayCurrency = () => {
    if (assets.length > 0) {
      const firstCurrency = assets[0].currency_code || 'USD';
      const isConsistent = assets.every(a => (a.currency_code || 'USD') === firstCurrency);
      if (isConsistent) return firstCurrency;
    }
    return prefCurrency;
  };

  const simCurrency = getDisplayCurrency();

  const [savings, setSavings] = useState(simulatorInput.savings);
  const [expenses, setExpenses] = useState(simulatorInput.expenses);
  const [insurance, setInsurance] = useState(simulatorInput.insurance);
  const [emis, setEmis] = useState(simulatorInput.emis);
  const [dependents, setDependents] = useState(simulatorInput.dependents);

  // Sync state on change
  useEffect(() => {
    saveSimulator({ savings, expenses, insurance, emis, dependents });
  }, [savings, expenses, insurance, emis, dependents, saveSimulator]);

  // Read active life insurance total value from registered vault if possible
  useEffect(() => {
    const lifeInsuranceValue = assets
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
        const amount = current.valuation_amount !== undefined ? current.valuation_amount : current.value;
        const originalCurrency = current.currency_code || 'USD';
        return sum + convertCurrency(amount, originalCurrency, simCurrency);
      }, 0);
    
    if (lifeInsuranceValue > 0) {
      const timer = setTimeout(() => {
        setInsurance(lifeInsuranceValue);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [assets, simCurrency]);

  const monthlyOutflow = expenses + emis;
  
  // Calculate AI Risk Report
  const riskReport = aiEngine.calculateFinancialRisk(
    savings,
    expenses,
    insurance,
    emis,
    dependents,
    assets,
    prefCurrency
  );

  // Predict Survival duration (in months)
  const survivalWithoutInsurance = monthlyOutflow > 0 ? (savings / monthlyOutflow) : 120;
  const survivalWithInsurance = monthlyOutflow > 0 ? ((savings + insurance) / monthlyOutflow) : 240;

  const formatDurationText = (months: number) => {
    if (months >= 120) return '10+ Years (Highly Secure)';
    if (months >= 36) return `${(months / 12).toFixed(1)} Years (Secure)`;
    if (months >= 12) return `${(months / 12).toFixed(1)} Years (Stable)`;
    if (months >= 6) return `${months.toFixed(1)} Months (Caution)`;
    return `${months.toFixed(1)} Months (Critical Risk)`;
  };

  // SVG Chart data path generators for Scenario A (Savings only) and Scenario B (Savings + Insurance)
  const pointsWithout = [];
  const pointsWith = [];
  const chartMonths = 24;

  for (let m = 0; m <= chartMonths; m++) {
    // Cash only
    const valWithout = Math.max(0, savings - (monthlyOutflow * m));
    pointsWithout.push({ month: m, val: valWithout });

    // Cash + Life insurance infusion at Month 3
    let valWith = savings - (monthlyOutflow * m);
    if (m >= 3) {
      valWith += insurance;
    }
    valWith = Math.max(0, valWith);
    pointsWith.push({ month: m, val: valWith });
  }

  const maxVal = Math.max(savings + insurance, 100000);
  
  const pathWithoutData = pointsWithout
    .map((p, i) => {
      const x = (p.month / chartMonths) * 320;
      const y = 120 - ((p.val / maxVal) * 100);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  const pathWithData = pointsWith
    .map((p, i) => {
      const x = (p.month / chartMonths) * 320;
      const y = 120 - ((p.val / maxVal) * 100);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  const areaWithoutData = `${pathWithoutData} L 320 120 L 0 120 Z`;
  const areaWithData = `${pathWithData} L 320 120 L 0 120 Z`;

  // Risk Badge Styling
  const getRiskDetails = (level: string) => {
    switch (level) {
      case 'High':
        return { text: 'Critical Exposure', color: 'text-rose-400 bg-rose-500/10 border-rose-500/25', stroke: 'stroke-rose-500' };
      case 'Medium':
        return { text: 'Elevated Risk', color: 'text-amber-400 bg-amber-500/10 border-amber-500/25', stroke: 'stroke-amber-500' };
      default:
        return { text: 'Low Vulnerability', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25', stroke: 'stroke-emerald-500' };
    }
  };

  const riskDetails = getRiskDetails(riskReport.level);

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-slate-900 to-indigo-950/20 border border-slate-800/80 rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 bg-brand-500/5 w-64 h-64 rounded-full blur-3xl pointer-events-none" />
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <LineChartIcon className="w-6 h-6 text-brand-400" /> Financial Future Simulator
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Simulate household cash survival timelines and model dependent coverage risks.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-300">
          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span>Real-time Risk Index Solver</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Sliders Controls */}
        <div className="lg:col-span-2 glass-card p-6 space-y-6">
          <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-200">Simulation Variables</h3>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Adjust Fields Below</span>
          </div>

          {/* Slider 1: Liquid Savings */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-emerald-400" /> Liquid Cash & Savings
              </span>
              <span className="text-emerald-400 font-mono text-sm font-bold">{formatCurrency(savings, simCurrency)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1000000"
              step="5000"
              value={savings}
              onChange={(e) => setSavings(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>{formatCurrency(0, simCurrency)}</span>
              <span>{formatCurrency(500000, simCurrency)}</span>
              <span>{formatCurrency(1000000, simCurrency)}</span>
            </div>
          </div>

          {/* Slider 2: Monthly Expenses */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Monthly Essential Bills
              </span>
              <span className="text-slate-100 font-mono text-sm font-bold">{formatCurrency(expenses, simCurrency)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="20000"
              step="200"
              value={expenses}
              onChange={(e) => setExpenses(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>{formatCurrency(0, simCurrency)}</span>
              <span>{formatCurrency(10000, simCurrency)}</span>
              <span>{formatCurrency(20000, simCurrency)}</span>
            </div>
          </div>

          {/* Slider 3: EMIs Liabilities */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-rose-400" /> Monthly Debt Obligations (EMIs)
              </span>
              <span className="text-rose-400 font-mono text-sm font-bold">{formatCurrency(emis, simCurrency)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="15000"
              step="100"
              value={emis}
              onChange={(e) => setEmis(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>{formatCurrency(0, simCurrency)}</span>
              <span>{formatCurrency(7500, simCurrency)}</span>
              <span>{formatCurrency(15000, simCurrency)}</span>
            </div>
          </div>

          {/* Slider 4: Life Insurance */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline text-xs font-semibold text-slate-300 flex-wrap gap-2">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" /> Term Life Cover Payout
              </span>
              <span className="text-indigo-400 font-mono text-sm font-bold">
                {formatCurrency(insurance, simCurrency)} 
                {assets.some(a => a.category === 'insurance' && (
                  a.name.toLowerCase().includes('life') ||
                  a.name.toLowerCase().includes('term') ||
                  a.name.toLowerCase().includes('lic') ||
                  a.name.toLowerCase().includes('endowment') ||
                  a.name.toLowerCase().includes('wholelife') ||
                  a.name.toLowerCase().includes('whole life') ||
                  a.name.toLowerCase().includes('death')
                )) && ' (Synced)'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="3000000"
              step="25000"
              value={insurance}
              onChange={(e) => setInsurance(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>{formatCurrency(0, simCurrency)}</span>
              <span>{formatCurrency(1500000, simCurrency)}</span>
              <span>{formatCurrency(3000000, simCurrency)}</span>
            </div>
          </div>

          {/* Slider 5: Dependents */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" /> Dependents Count
              </span>
              <span className="text-white font-mono text-sm font-bold">{dependents} dependents</span>
            </div>
            <input
              type="range"
              min="0"
              max="6"
              step="1"
              value={dependents}
              onChange={(e) => setDependents(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
          </div>

        </div>

        {/* Right Side: Risk score, Projections & Drawdown Chart */}
        <div className="glass-card p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            
            {/* Circular Risk Index solver */}
            <div className="flex justify-between items-center border-b border-slate-900 pb-3">
              <h3 className="text-sm font-bold text-slate-200">Projections & Diagnostics</h3>
              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${riskDetails.color}`}>
                {riskDetails.text}
              </span>
            </div>

            <div className="flex flex-row items-center gap-6 justify-around py-1.5 bg-slate-950/40 border border-slate-900 rounded-2xl p-4">
              <div className="relative w-28 h-28 shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    className="stroke-slate-900"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    className={`transition-all duration-1000 ${riskDetails.stroke}`}
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray="263.89"
                    strokeDashoffset={263.89 - (263.89 * riskReport.score) / 100}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-white">{riskReport.score}</span>
                  <span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold mt-0.5">Risk Index</span>
                </div>
              </div>

              <div className="space-y-3.5 flex-1 min-w-0">
                <div>
                  <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Liquid Savings Survival</span>
                  <p className={`text-xs font-bold mt-1 ${survivalWithoutInsurance >= 6 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatDurationText(survivalWithoutInsurance)}
                  </p>
                </div>
                <div>
                  <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Insurance Infusion Survival</span>
                  <p className="text-xs font-bold text-indigo-400 mt-1">
                    {formatDurationText(survivalWithInsurance)}
                  </p>
                </div>
              </div>
            </div>

            {/* SVG Visual Drawdown chart */}
            <div className="space-y-2.5">
              <div className="flex justify-between text-[9px] text-slate-500 uppercase font-semibold">
                <span>Asset Drawdown Curve (24M)</span>
                <span className="text-[8px] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Savings only
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> With Payout
                </span>
              </div>
              <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 h-28 flex items-center justify-center relative overflow-hidden">
                {insurance > 0 && (
                  <div className="absolute top-2 left-8 text-[7px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1 py-0.5 rounded uppercase tracking-widest z-10">
                    M3 Claim Infusion
                  </div>
                )}
                <svg className="w-full h-full" viewBox="0 0 320 120" preserveAspectRatio="none">
                  {/* Fill Area Scenario B */}
                  <path
                    d={areaWithData}
                    fill="url(#gradWith)"
                    opacity="0.1"
                  />
                  {/* Fill Area Scenario A */}
                  <path
                    d={areaWithoutData}
                    fill="url(#gradWithout)"
                    opacity="0.1"
                  />
                  {/* Line Scenario A */}
                  <path
                    d={pathWithoutData}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />
                  {/* Line Scenario B */}
                  <path
                    d={pathWithData}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                  />
                  <defs>
                    <linearGradient id="gradWith" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="gradWithout" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#f43f5e" />
                      <stop offset="100%" stopColor="#881337" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </div>

          {/* AI Advisor continuity diagnostics insights */}
          <div className="p-4 bg-brand-500/5 border border-brand-500/10 rounded-2xl space-y-2.5 max-h-[160px] overflow-y-auto no-scrollbar">
            <div className="flex items-center gap-1.5 border-b border-brand-500/10 pb-2">
              <Lightbulb className="w-4 h-4 text-brand-400 shrink-0" />
              <span className="text-[10px] text-brand-400 font-bold uppercase tracking-wider">AI Continuity Diagnostics</span>
            </div>
            <div className="space-y-2 text-[10px] text-slate-300 leading-relaxed">
              {riskReport.insights.length === 0 ? (
                <p className="text-emerald-400">✨ Continuous parameters show excellent survival indicators. Minimal exposure risks.</p>
              ) : (
                riskReport.insights.map((insight, idx) => (
                  <div key={idx} className="flex gap-1.5 items-start">
                    <span className="text-brand-400 mt-0.5">•</span>
                    <p>{insight}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
