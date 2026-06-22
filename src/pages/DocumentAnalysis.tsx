import React, { useState } from 'react';
import { 
  BrainCircuit, 
  ShieldCheck, 
  AlertTriangle,
  FolderOpen,
  Calendar,
  Sparkles,
  UserCheck,
  Activity,
  HeartPulse,
  Stethoscope,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/currency';

interface DocumentAnalysisProps {
  setPage: (page: string) => void;
}

export const DocumentAnalysis: React.FC<DocumentAnalysisProps> = ({ setPage }) => {
  const { documents, prefCurrency, addAsset, reAnalyzeDocument } = useApp();
  const [syncing, setSyncing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const analyzedDocs = documents.filter(d => d.status === 'analyzed');

  const normalizeDate = (value?: string) => {
    const trimmed = value?.trim();
    if (!trimmed || /^(unknown|n\/a|na|none|not available|information not detected|not detected|-+)$/i.test(trimmed)) {
      return '';
    }

    const isoDate = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (isoDate) {
      const [, year, month, day] = isoDate;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    const dmyDate = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (dmyDate) {
      const [, day, month, year] = dmyDate;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
  };
  
  const [selectedDocId, setSelectedDocId] = useState<string>(
    analyzedDocs.length > 0 ? analyzedDocs[0].id : ''
  );

  const activeDoc = analyzedDocs.find(d => d.id === selectedDocId) || analyzedDocs[0];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <BrainCircuit className="w-6 h-6 text-brand-400" /> AI Document Extraction Dashboard
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Review details parsed by LifeVault AI from uploaded policies and certificates.
        </p>
      </div>

      {analyzedDocs.length === 0 ? (
        <div className="glass-card p-12 text-center max-w-xl mx-auto space-y-5">
          <div className="p-4 rounded-full bg-slate-900 text-brand-400 border border-slate-800 w-max mx-auto shadow-md">
            <BrainCircuit className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">No Analyzed Documents Found</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Upload a digital copy of your insurance contracts or statements. The AI parser will scan and structure the parameters here.
            </p>
          </div>
          <button
            onClick={() => setPage('upload')}
            className="btn-primary py-2.5 px-6 mx-auto text-xs font-semibold"
          >
            Go to Upload Center
          </button>
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Document Selector Header */}
          <div className="glass-card p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select Scan Record:</span>
            <div className="flex gap-2 w-full sm:w-auto">
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="glass-input text-xs py-2 px-3.5 w-full sm:w-64"
              >
                {analyzedDocs.map(doc => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fileName} ({doc.category})
                  </option>
                ))}
              </select>
              {activeDoc && !activeDoc.extractedData?.provider && (
                <span className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <Loader2 className="w-3 h-3 animate-spin" /> AI Extracting...
                </span>
              )}
            </div>
          </div>

          {/* Side-by-side panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left Panel: Simulated scanned file highlights */}
            <div className="glass-card p-6 flex flex-col justify-between h-[550px] relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-brand-500/5 w-64 h-64 rounded-full blur-3xl pointer-events-none" />
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-brand-400" /> Digital File Scan Layout
                </h3>
                
                {/* Visual simulator layout */}
                <div className="bg-slate-950 border border-slate-900 rounded-xl p-5 h-96 font-mono text-[10px] text-slate-400 overflow-y-auto leading-relaxed relative selection:bg-brand-500/20">
                  <div className="absolute top-4 right-4 bg-slate-900 text-slate-500 border border-slate-800 px-2 py-0.5 rounded text-[8px] uppercase tracking-widest font-bold">
                    OCR Scan Image
                  </div>
                  
                  <p className="text-slate-500 border-b border-slate-900 pb-2 mb-4">
                    [FILE: {activeDoc.fileName}] &bull; SIZE: {activeDoc.fileSize}
                  </p>

                  <p className="mb-4">
                    {activeDoc.category === 'medical' ? (
                      <>
                        CONFIDENTIAL MEDICAL REPORT AND DIAGNOSTIC EVALUATION.<br />
                        ISSUED BY ATTENDING PHYSICIAN / CLINICAL FACILITY.
                      </>
                    ) : activeDoc.category === 'bank' ? (
                      <>
                        OFFICIAL STATEMENT OF ACCOUNT AND FINANCIAL HOLDINGS.<br />
                        GENERATED BY DEPOSITORY INSTITUTION.
                      </>
                    ) : (
                      <>
                        REGISTRATION OF AGREEMENT AND COVER SCHEDULE FOR SCHEMES.<br />
                        PARTICIPATING GROUP MEMBERS UNDER THE TRUST DEED CONTRACT.
                      </>
                    )}
                  </p>
                  
                  <p className="mb-4">
                    1. {activeDoc.category === 'medical' ? 'ATTENDING FACILITY/DOCTOR' : 'COVER ISSUED BY'}: <span className="bg-indigo-500/20 text-indigo-300 px-1 rounded border border-indigo-500/30 font-bold">{activeDoc.extractedData?.provider || 'Information not detected'}</span><br />
                    2. REFERENCE INDEX CODE: <span className="text-slate-200">{activeDoc.category === 'bank' ? activeDoc.extractedData?.accountNumber : activeDoc.extractedData?.policyNumber || 'Information not detected'}</span>
                  </p>

                  <p className="mb-4">
                    THIS AGREEMENT ASSURES PAYMENTS IN ACCORDANCE WITH SCHEDULES HEREIN TO ENTRUSTED HEIRS.<br />
                    THE DESIGNATED PRIMARY BENEFICIARY FOR THE COVER VALUE IS:<br />
                    <span className="bg-emerald-500/20 text-emerald-300 px-1 rounded border border-emerald-500/30 font-bold">
                      {activeDoc.extractedData?.nomineeName || 'Information not detected'}
                    </span>
                  </p>

                  <p className="mb-4">
                    AGGREGATE RECOVERY VALUE CAP NOT TO EXCEED:<br />
                    <span className="bg-violet-500/20 text-violet-300 px-1 rounded border border-violet-500/30 font-bold">
                      {formatCurrency(activeDoc.extractedData?.value || 0, activeDoc.extractedData?.currency_code || prefCurrency)}
                    </span>
                  </p>

                  <p className="mb-4">
                    RENEWAL OR TERMINATION SPECIFICATION CONDITIONS WILL TAKE EFFECT ON:<br />
                    <span className="bg-amber-500/20 text-amber-300 px-1 rounded border border-amber-500/30 font-bold">
                      {activeDoc.extractedData?.expiryDate || 'Information not detected'}
                    </span>
                  </p>

                  {(activeDoc.extractedData?.diseases?.length || activeDoc.extractedData?.medications?.length || activeDoc.extractedData?.doctorNames?.length) ? (
                    <div className="mt-6 p-3 border border-rose-500/20 bg-rose-500/5 rounded-lg space-y-3">
                      <p className="text-[9px] text-rose-400 font-bold uppercase tracking-widest border-b border-rose-500/20 pb-1">
                        Medical & Health Diagnostics Extracted
                      </p>
                      {activeDoc.extractedData.diseases && activeDoc.extractedData.diseases.length > 0 && (
                        <p>
                          DIAGNOSED CONDITIONS:<br />
                          {activeDoc.extractedData.diseases.map((d, i) => (
                            <span key={i} className="bg-rose-500/20 text-rose-300 px-1 mr-1 rounded border border-rose-500/30 font-bold">{d}</span>
                          ))}
                        </p>
                      )}
                      {activeDoc.extractedData.medications && activeDoc.extractedData.medications.length > 0 && (
                        <p>
                          PRESCRIBED MEDICATIONS:<br />
                          {activeDoc.extractedData.medications.map((m, i) => (
                            <span key={i} className="bg-cyan-500/20 text-cyan-300 px-1 mr-1 rounded border border-cyan-500/30 font-bold">{m}</span>
                          ))}
                        </p>
                      )}
                      {activeDoc.extractedData.doctorNames && activeDoc.extractedData.doctorNames.length > 0 && (
                        <p>
                          ATTENDING PHYSICIANS:<br />
                          {activeDoc.extractedData.doctorNames.map((dr, i) => (
                            <span key={i} className="bg-emerald-500/20 text-emerald-300 px-1 mr-1 rounded border border-emerald-500/30 font-bold">{dr}</span>
                          ))}
                        </p>
                      )}
                    </div>
                  ) : null}

                  <p className="text-slate-600 mt-12 text-[8px] uppercase">
                    Verification signatures: Verified by LifeVault OCR-BERT parser.
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-500 pt-4 border-t border-slate-900">
                <span>OCR Scanning Mode: 300 DPI Raw Extract</span>
                <span className="text-brand-400 font-bold">Entity Highlights Active</span>
              </div>
            </div>

            {/* Right Panel: Structured Extractions */}
            <div className="glass-card p-6 flex flex-col justify-between min-h-[550px] h-auto pb-6">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-6 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-brand-400 animate-pulse" /> AI Parsed Parameters
                </h3>

                <div className="space-y-4">
                  {/* Dynamic Grid fields based on category */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">
                        {activeDoc.category === 'property' ? 'Registry' : activeDoc.category === 'bank' ? 'Bank Name' : activeDoc.category === 'medical' ? 'Hospital / Doctor' : 'Institution / Provider'}
                      </span>
                      <p className="text-xs font-bold text-white mt-0.5">{activeDoc.extractedData?.provider || 'Information not detected'}</p>
                    </div>

                    {activeDoc.category !== 'medical' && (
                      <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">
                          {activeDoc.category === 'property' ? 'Deed Number' : activeDoc.category === 'bank' ? 'Account Number' : 'Policy Number'}
                        </span>
                        <p className="text-xs font-mono font-bold text-slate-300 mt-0.5">
                          {activeDoc.category === 'bank' ? activeDoc.extractedData?.accountNumber || activeDoc.extractedData?.policyNumber || 'Information not detected' : activeDoc.extractedData?.policyNumber || 'Information not detected'}
                        </p>
                      </div>
                    )}

                    {activeDoc.category === 'bank' && (
                      <>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Account Type</span>
                          <p className="text-xs font-bold text-white mt-0.5">{activeDoc.extractedData?.accountType || 'Savings'}</p>
                        </div>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Current Balance</span>
                          <p className="text-xs font-mono font-bold text-brand-400 mt-0.5">
                            {formatCurrency(activeDoc.extractedData?.currentBalance || activeDoc.extractedData?.coverageAmount || 0, activeDoc.extractedData?.currency_code || prefCurrency)}
                          </p>
                        </div>
                      </>
                    )}

                    {activeDoc.category === 'property' && (
                      <>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Property Value</span>
                          <p className="text-xs font-mono font-bold text-brand-400 mt-0.5">
                            {formatCurrency(activeDoc.extractedData?.estimatedPropertyValue || activeDoc.extractedData?.coverageAmount || 0, activeDoc.extractedData?.currency_code || prefCurrency)}
                          </p>
                        </div>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Owner Name</span>
                          <p className="text-xs font-bold text-white mt-0.5">{activeDoc.extractedData?.ownerName || 'Information not detected'}</p>
                        </div>
                      </>
                    )}

                    {activeDoc.category === 'medical' && (
                      <>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl col-span-full">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Diagnosis</span>
                          <p className="text-xs font-bold text-rose-400 mt-0.5">{activeDoc.extractedData?.diagnosis || 'Information not detected'}</p>
                        </div>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl col-span-full">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Medicines</span>
                          <p className="text-xs font-bold text-slate-300 mt-0.5">{activeDoc.extractedData?.medicines || 'Information not detected'}</p>
                        </div>
                      </>
                    )}

                    {activeDoc.category === 'subscription' && (
                      <>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Monthly Cost</span>
                          <p className="text-xs font-mono font-bold text-brand-400 mt-0.5">
                            {formatCurrency(activeDoc.extractedData?.monthlyCost || 0, activeDoc.extractedData?.currency_code || prefCurrency)}
                          </p>
                        </div>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Auto Renewal</span>
                          <p className="text-xs font-bold text-white mt-0.5">{activeDoc.extractedData?.autoRenewal || 'No'}</p>
                        </div>
                      </>
                    )}

                    {['insurance', 'bank', 'subscription'].includes(activeDoc.category) && (
                      <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Registered Beneficiary / Nominee</span>
                        <p className="text-xs font-bold text-emerald-400 mt-0.5">
                          {activeDoc.extractedData?.nomineeName || activeDoc.extractedData?.nominee || 'Information not detected'}
                        </p>
                      </div>
                    )}

                    {['insurance', 'subscription'].includes(activeDoc.category) && (
                      <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">
                          {activeDoc.category === 'subscription' ? 'Renewal Date' : 'Expiry Date'}
                        </span>
                        <p className="text-xs font-bold text-white mt-0.5">
                          {activeDoc.extractedData?.expiryDate || activeDoc.extractedData?.importantDates || 'Information not detected'}
                        </p>
                      </div>
                    )}

                    {activeDoc.category === 'insurance' && (
                      <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Coverage Amount</span>
                        <p className="text-xs font-mono font-bold text-brand-400 mt-0.5">
                          {formatCurrency(activeDoc.extractedData?.coverageAmount || activeDoc.extractedData?.value || 0, activeDoc.extractedData?.currency_code || prefCurrency)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Healthcare Intelligence Module */}
                  {activeDoc.category === 'medical' && (activeDoc.extractedData?.diseases?.length || activeDoc.extractedData?.doctorNames?.length || activeDoc.extractedData?.medications?.length || activeDoc.extractedData?.hospitalNames?.length) ? (
                    <div className="p-4 bg-gradient-to-r from-rose-950/20 to-slate-950 border border-rose-500/20 rounded-xl space-y-3">
                      <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5 border-b border-rose-500/20 pb-2">
                        <Activity className="w-4 h-4" /> Healthcare Intelligence
                      </h4>
                      <div className="flex flex-wrap gap-4 text-xs">
                        {activeDoc.extractedData.diseases && activeDoc.extractedData.diseases.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold flex items-center gap-1">
                              <HeartPulse className="w-3 h-3" /> Conditions
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {activeDoc.extractedData.diseases.map((d, i) => (
                                <span key={i} className="bg-rose-500/10 text-rose-300 px-2 py-0.5 rounded-full font-medium border border-rose-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeDoc.extractedData.doctorNames && activeDoc.extractedData.doctorNames.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold flex items-center gap-1">
                              <Stethoscope className="w-3 h-3" /> Doctors
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {activeDoc.extractedData.doctorNames.map((d, i) => (
                                <span key={i} className="bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded-full font-medium border border-emerald-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeDoc.extractedData.hospitalNames && activeDoc.extractedData.hospitalNames.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Hospitals</span>
                            <div className="flex flex-wrap gap-1">
                              {activeDoc.extractedData.hospitalNames.map((d, i) => (
                                <span key={i} className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded-full font-medium border border-indigo-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeDoc.extractedData.medications && activeDoc.extractedData.medications.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Medications</span>
                            <div className="flex flex-wrap gap-1">
                              {activeDoc.extractedData.medications.map((d, i) => (
                                <span key={i} className="bg-cyan-500/10 text-cyan-300 px-2 py-0.5 rounded-full font-medium border border-cyan-500/20">{d}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeDoc.extractedData.bloodGroup && (
                          <div className="space-y-1">
                            <span className="text-slate-500 font-semibold">Blood Group</span>
                            <div className="flex flex-wrap gap-1">
                              <span className="bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full font-medium border border-red-500/20 font-mono">{activeDoc.extractedData.bloodGroup}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* AI EXTRACTED LEGACY REPORT */}
                  <div className="border border-brand-500/20 bg-brand-950/10 rounded-2xl p-4 space-y-4 mt-2">
                    <h4 className="text-xs font-bold text-brand-400 uppercase tracking-widest flex items-center gap-1.5 border-b border-brand-500/15 pb-2">
                      <BrainCircuit className="w-4.5 h-4.5 text-brand-400 animate-pulse" /> AI Extraction Legacy Report
                    </h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Report / Summary */}
                      <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1">
                        <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider block">Report Summary</span>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {activeDoc.extractedData?.summary || 'No report summary available.'}
                        </p>
                      </div>

                      {/* Risks */}
                      <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5">
                        <span className="text-[9px] text-rose-400 font-bold uppercase tracking-wider block">Legacy Risks</span>
                        <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                          {activeDoc.extractedData?.risks && activeDoc.extractedData.risks.length > 0 ? (
                            activeDoc.extractedData.risks.map((r: string, idx: number) => (
                              <li key={idx} className="leading-relaxed">{r}</li>
                            ))
                          ) : (
                            <li className="text-slate-500 list-none">No legacy risks detected.</li>
                          )}
                        </ul>
                      </div>

                      {/* Strengths */}
                      <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5">
                        <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider block">Strengths</span>
                        <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                          {activeDoc.extractedData?.strengths && activeDoc.extractedData.strengths.length > 0 ? (
                            activeDoc.extractedData.strengths.map((s: string, idx: number) => (
                              <li key={idx} className="leading-relaxed">{s}</li>
                            ))
                          ) : (
                            <li className="text-slate-500 list-none">No legacy strengths noted.</li>
                          )}
                        </ul>
                      </div>

                      {/* Recommendations */}
                      <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5">
                        <span className="text-[9px] text-amber-400 font-bold uppercase tracking-wider block">Recommendations</span>
                        <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                          {activeDoc.extractedData?.recommendations && activeDoc.extractedData.recommendations.length > 0 ? (
                            activeDoc.extractedData.recommendations.map((rec: string, idx: number) => (
                              <li key={idx} className="leading-relaxed">{rec}</li>
                            ))
                          ) : (
                            <li className="text-slate-500 list-none">No recommendations available.</li>
                          )}
                        </ul>
                      </div>

                      {/* Guidance */}
                      <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5 col-span-full">
                        <span className="text-[9px] text-brand-400 font-bold uppercase tracking-wider block">Claim Guidance & Handover Steps</span>
                        <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                          {activeDoc.extractedData?.guidance && activeDoc.extractedData.guidance.length > 0 ? (
                            activeDoc.extractedData.guidance.map((g: string, idx: number) => (
                              <li key={idx} className="leading-relaxed">{g}</li>
                            ))
                          ) : (
                            <li className="text-slate-500 list-none">No guidance available.</li>
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action sync verification */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-900 mt-4">
                {['insurance', 'bank', 'property', 'investment', 'loan', 'subscription', 'medical'].includes(activeDoc.category.toLowerCase()) && (
                  <button
                    onClick={async () => {
                      setSyncing(true);
                      try {
                        const defaultVal = activeDoc.extractedData?.value || activeDoc.extractedData?.coverageAmount || activeDoc.extractedData?.currentBalance || activeDoc.extractedData?.estimatedPropertyValue || activeDoc.extractedData?.monthlyCost || 0;
                        await addAsset({
                          category: activeDoc.category as any,
                          name: activeDoc.fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' '),
                          provider: activeDoc.extractedData?.provider || activeDoc.fileName.split('.')[0],
                          value: defaultVal,
                          valuation_amount: defaultVal,
                          currency_code: activeDoc.extractedData?.currency_code || prefCurrency,
                          policyNumber: activeDoc.extractedData?.policyNumber || activeDoc.extractedData?.accountNumber || '',
                          expiryDate: normalizeDate(activeDoc.extractedData?.expiryDate || activeDoc.extractedData?.importantDates),
                          nomineeName: activeDoc.extractedData?.nomineeName || activeDoc.extractedData?.nominee || '',
                          status: 'active',
                          accountType: activeDoc.extractedData?.accountType,
                          currentBalance: activeDoc.extractedData?.currentBalance,
                          estimatedPropertyValue: activeDoc.extractedData?.estimatedPropertyValue,
                          ownerName: activeDoc.extractedData?.ownerName,
                          diagnosis: activeDoc.extractedData?.diagnosis,
                          medicines: activeDoc.extractedData?.medicines,
                          monthlyCost: activeDoc.extractedData?.monthlyCost,
                          autoRenewal: activeDoc.extractedData?.autoRenewal,
                          notes: activeDoc.extractedData?.summary || ''
                        });
                        alert('Asset successfully added to your Digital Vault!');
                        setPage('vault');
                      } catch (err: any) {
                        console.error(err);
                        alert(`Failed to sync asset to Vault: ${err.message || 'Unknown error'}`);
                      } finally {
                        setSyncing(false);
                      }
                    }}
                    disabled={syncing || analyzing}
                    className="flex-1 btn-primary py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4 text-white" />
                    <span>{syncing ? 'Syncing...' : 'Add to Digital Vault'}</span>
                  </button>
                )}
                <button
                  onClick={async () => {
                    if (!activeDoc) return;
                    setAnalyzing(true);
                    try {
                      await reAnalyzeDocument(activeDoc.id);
                    } catch (err) {
                      console.error('Re-analysis failed:', err);
                      alert('Re-analysis failed. Check console for details.');
                    } finally {
                      setAnalyzing(false);
                    }
                  }}
                  disabled={analyzing}
                  className="btn-secondary py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  <span>{analyzing ? 'Analyzing...' : 'Re-Analyze with AI'}</span>
                </button>
                <button
                  onClick={() => setPage('upload')}
                  className="btn-secondary py-2.5 text-xs font-semibold"
                >
                  Upload Another Document
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};
