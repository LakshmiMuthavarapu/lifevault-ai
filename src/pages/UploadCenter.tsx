import React, { useState, useRef, useEffect } from 'react';
import { 
  UploadCloud, 
  FileText, 
  Trash2, 
  BrainCircuit, 
  Sparkles,
  ArrowRight,
  FileCheck,
  Loader2,
  AlertTriangle,
  Eye,
  Download,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  ShieldAlert
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/currency';
import { api } from '../lib/api';
import { isMissingExtractedValue, normalizeExtractedData } from '../lib/documentExtraction';

interface UploadCenterProps {
  setPage: (page: string) => void;
}

const FIELD_LABELS: Record<string, string> = {
  provider: 'Provider / Institution Name',
  policyNumber: 'Policy / Deed Reference Number',
  accountNumber: 'Account Number',
  nominee: 'Nominee / Beneficiary',
  coverageAmount: 'Coverage Amount / Subscription Cost',
  importantDates: 'Important Dates (Expiry/Renewal)',
  summary: 'Document Summary',
  documentType: 'Document Type',
  accountType: 'Account Type',
  currentBalance: 'Current Balance',
  estimatedPropertyValue: 'Estimated Property Value',
  ownerName: 'Owner Name',
  diagnosis: 'Diagnosis',
  medicines: 'Medicines',
  monthlyCost: 'Monthly Cost',
  autoRenewal: 'Auto Renewal'
};

const validateDocumentAnalysis = (category: string, analysis: any) => {
  if (!analysis) return { isValid: false, missingFields: [] };
  
  // Reconcile and normalize equivalent key variants
  const norm = { ...analysis };
  if (norm.provider === undefined && norm.institution !== undefined) norm.provider = norm.institution;
  if (norm.policyNumber === undefined && norm.accountNumber !== undefined) norm.policyNumber = norm.accountNumber;
  if (norm.accountNumber === undefined && norm.policyNumber !== undefined) norm.accountNumber = norm.policyNumber;
  
  if (norm.nominee === undefined && norm.nomineeName !== undefined) norm.nominee = norm.nomineeName;
  if (norm.nomineeName === undefined && norm.nominee !== undefined) norm.nomineeName = norm.nominee;
  
  if (norm.importantDates === undefined && norm.expiryDate !== undefined) norm.importantDates = norm.expiryDate;
  if (norm.expiryDate === undefined && norm.importantDates !== undefined) norm.expiryDate = norm.importantDates;
  
  if (norm.coverageAmount === undefined) {
    if (norm.value !== undefined) norm.coverageAmount = norm.value;
    else if (norm.estimatedPropertyValue !== undefined) norm.coverageAmount = norm.estimatedPropertyValue;
    else if (norm.currentBalance !== undefined) norm.coverageAmount = norm.currentBalance;
    else if (norm.monthlyCost !== undefined) norm.coverageAmount = norm.monthlyCost;
  }
  if (norm.value === undefined && norm.coverageAmount !== undefined) norm.value = norm.coverageAmount;
  if (norm.currentBalance === undefined && norm.coverageAmount !== undefined) norm.currentBalance = norm.coverageAmount;
  if (norm.estimatedPropertyValue === undefined && norm.coverageAmount !== undefined) norm.estimatedPropertyValue = norm.coverageAmount;
  if (norm.monthlyCost === undefined && norm.coverageAmount !== undefined) norm.monthlyCost = norm.coverageAmount;

  const missingFields: string[] = [];

  const isEmpty = (val: any) => isMissingExtractedValue(val);

  switch (category) {
    case 'insurance':
      if (isEmpty(norm.provider)) missingFields.push('provider');
      if (isEmpty(norm.policyNumber)) missingFields.push('policyNumber');
      if (isEmpty(norm.nominee)) missingFields.push('nominee');
      if (isEmpty(norm.coverageAmount) || Number(norm.coverageAmount) <= 0 || isNaN(Number(norm.coverageAmount))) {
        missingFields.push('coverageAmount');
      }
      if (isEmpty(norm.importantDates)) missingFields.push('importantDates');
      break;

    case 'bank':
      if (isEmpty(norm.provider)) missingFields.push('provider');
      if (isEmpty(norm.accountNumber)) missingFields.push('accountNumber');
      if (isEmpty(norm.accountType)) missingFields.push('accountType');
      if (isEmpty(norm.currentBalance) || isNaN(Number(norm.currentBalance))) missingFields.push('currentBalance');
      if (isEmpty(norm.nominee)) missingFields.push('nominee');
      break;

    case 'medical':
      if (isEmpty(norm.provider)) missingFields.push('provider');
      if (isEmpty(norm.diagnosis)) missingFields.push('diagnosis');
      if (isEmpty(norm.medicines)) missingFields.push('medicines');
      if (isEmpty(norm.summary)) missingFields.push('summary');
      break;

    case 'property':
      if (isEmpty(norm.provider)) missingFields.push('provider');
      if (isEmpty(norm.policyNumber)) missingFields.push('policyNumber');
      if (isEmpty(norm.estimatedPropertyValue) || isNaN(Number(norm.estimatedPropertyValue))) missingFields.push('estimatedPropertyValue');
      if (isEmpty(norm.ownerName)) missingFields.push('ownerName');
      break;

    case 'subscription':
      if (isEmpty(norm.provider)) missingFields.push('provider');
      if (isEmpty(norm.importantDates)) missingFields.push('importantDates');
      if (isEmpty(norm.coverageAmount) || Number(norm.coverageAmount) <= 0 || isNaN(Number(norm.coverageAmount))) {
        missingFields.push('coverageAmount');
      }
      if (isEmpty(norm.monthlyCost) || isNaN(Number(norm.monthlyCost))) missingFields.push('monthlyCost');
      if (isEmpty(norm.autoRenewal)) missingFields.push('autoRenewal');
      break;

    default:
      if (isEmpty(norm.provider)) missingFields.push('provider');
      break;
  }

  return {
    isValid: missingFields.length === 0,
    missingFields
  };
};

export const UploadCenter: React.FC<UploadCenterProps> = ({ setPage }) => {
  const { documents, getFileText, uploadDocument, deleteDocument, addAsset, prefCurrency } = useApp();
  
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('insurance');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validation States
  const [validationResult, setValidationResult] = useState<{
    isValid: boolean;
    missingFields: string[];
    analysis: any;
  } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const [tempFile, setTempFile] = useState<File | null>(null);
  const [isSavingAfterCorrection, setIsSavingAfterCorrection] = useState(false);

  const isRequired = (key: string) => {
    switch (selectedCategory) {
      case 'insurance':
        return ['provider', 'policyNumber', 'nominee', 'coverageAmount', 'importantDates'].includes(key);
      case 'bank':
        return ['provider', 'accountNumber', 'accountType', 'currentBalance', 'nominee'].includes(key);
      case 'medical':
        return ['provider', 'diagnosis', 'medicines', 'summary'].includes(key);
      case 'property':
        return ['provider', 'policyNumber', 'estimatedPropertyValue', 'ownerName'].includes(key);
      case 'subscription':
        return ['provider', 'importantDates', 'coverageAmount', 'monthlyCost', 'autoRenewal'].includes(key);
      default:
        return key === 'provider';
    }
  };

  const isEmpty = (val: any) => {
    if (val === null || val === undefined) return true;
    if (typeof val === 'string' && val.trim() === '') return true;
    return false;
  };

  const handleFieldChange = (field: string, value: any) => {
    if (!validationResult) return;
    const updatedAnalysis = { ...validationResult.analysis, [field]: value };
    const validation = validateDocumentAnalysis(selectedCategory, updatedAnalysis);
    setValidationResult({
      isValid: validation.isValid,
      missingFields: validation.missingFields,
      analysis: updatedAnalysis
    });
  };

  const toNumber = (value: any) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };

  const getAssetValue = (category: string, analysis: any) => {
    if (category === 'bank') return toNumber(analysis.currentBalance || analysis.coverageAmount || analysis.value);
    if (category === 'property') return toNumber(analysis.estimatedPropertyValue || analysis.coverageAmount || analysis.value);
    if (category === 'subscription') return toNumber(analysis.monthlyCost) * 12 || toNumber(analysis.coverageAmount || analysis.value);
    return toNumber(analysis.coverageAmount || analysis.value || analysis.currentBalance || analysis.estimatedPropertyValue);
  };

  const createAssetFromAnalysis = async (file: File, category: string, analysis: any) => {
    const normalized = normalizeExtractedData(analysis);
    const value = getAssetValue(category, normalized);
    const provider = String(normalized.provider || 'Unknown Provider');
    const documentType = String(normalized.documentType || '').trim();
    const name = documentType && documentType.toLowerCase() !== category
      ? documentType
      : `${provider} ${category.charAt(0).toUpperCase() + category.slice(1)}`;

    await addAsset({
      category: category as any,
      name: name.trim() || file.name.replace(/\.[^/.]+$/, ''),
      provider,
      value,
      valuation_amount: value,
      currency_code: String(normalized.currency_code || prefCurrency),
      policyNumber: String(category === 'bank'
        ? normalized.accountNumber || normalized.policyNumber || ''
        : normalized.policyNumber || normalized.accountNumber || ''),
      expiryDate: String(normalized.expiryDate || normalized.importantDates || ''),
      nomineeName: String(normalized.nomineeName || normalized.nominee || ''),
      status: (normalized.status === 'expired' || normalized.status === 'pending' ? normalized.status : 'active') as 'active' | 'expired' | 'pending',
      notes: [
        `Created from uploaded document: ${file.name}`,
        normalized.summary ? `Summary: ${normalized.summary}` : ''
      ].filter(Boolean).join('\n'),
      accountType: String(normalized.accountType || ''),
      currentBalance: toNumber(normalized.currentBalance || normalized.coverageAmount || normalized.value),
      estimatedPropertyValue: toNumber(normalized.estimatedPropertyValue || normalized.coverageAmount || normalized.value),
      ownerName: String(normalized.ownerName || ''),
      diagnosis: String(normalized.diagnosis || ''),
      medicines: String(normalized.medicines || ''),
      monthlyCost: toNumber(normalized.monthlyCost || normalized.coverageAmount || normalized.value),
      autoRenewal: String(normalized.autoRenewal || '')
    });
  };

  const saveDocumentAndAsset = async (file: File, category: string, analysis: any) => {
    await uploadDocument(file, category, analysis);
    await createAssetFromAnalysis(file, category, analysis);
  };

  const handleSaveAfterCorrection = async () => {
    if (!tempFile || !validationResult || !validationResult.isValid) return;
    setIsSavingAfterCorrection(true);
    
    // Normalize and synchronize key variants before saving
    const finalAnalysis = { ...validationResult.analysis };
    if (finalAnalysis.nominee && !finalAnalysis.nomineeName) finalAnalysis.nomineeName = finalAnalysis.nominee;
    if (finalAnalysis.nomineeName && !finalAnalysis.nominee) finalAnalysis.nominee = finalAnalysis.nomineeName;
    
    if (finalAnalysis.expiryDate && !finalAnalysis.importantDates) finalAnalysis.importantDates = finalAnalysis.expiryDate;
    if (finalAnalysis.importantDates && !finalAnalysis.expiryDate) finalAnalysis.expiryDate = finalAnalysis.importantDates;
    
    if (finalAnalysis.coverageAmount && !finalAnalysis.value) finalAnalysis.value = finalAnalysis.coverageAmount;
    if (finalAnalysis.value && !finalAnalysis.coverageAmount) finalAnalysis.coverageAmount = finalAnalysis.value;
    
    if (finalAnalysis.currentBalance && !finalAnalysis.coverageAmount) finalAnalysis.coverageAmount = finalAnalysis.currentBalance;
    if (finalAnalysis.estimatedPropertyValue && !finalAnalysis.coverageAmount) finalAnalysis.coverageAmount = finalAnalysis.estimatedPropertyValue;
    if (finalAnalysis.monthlyCost && !finalAnalysis.coverageAmount) finalAnalysis.coverageAmount = finalAnalysis.monthlyCost;

    try {
      await saveDocumentAndAsset(tempFile, selectedCategory, finalAnalysis);
      setValidationResult(null);
      setTempFile(null);
      setToast({
        message: "Document scanned and asset added to your Digital Asset Vault.",
        type: "success"
      });
    } catch (err) {
      console.error("Failed to save document:", err);
      alert("Failed to save to the vault. Please try again.");
    } finally {
      setIsSavingAfterCorrection(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const processFile = async (file: File) => {
    setUploading(true);
    setValidationResult(null);
    setTempFile(null);
    try {
      const fileText = await getFileText(file);
      
      let analysis: any = {};
      try {
        analysis = normalizeExtractedData(
          await api.analyzeDocument(file.name, fileText, selectedCategory, prefCurrency)
        );
      } catch (err) {
        console.warn("AI extraction failed, proceeding with fallback inputs", err);
      }

      const prefilledAnalysis = { ...analysis };

      const validation = validateDocumentAnalysis(selectedCategory, prefilledAnalysis);
      
      if (validation.isValid) {
        await saveDocumentAndAsset(file, selectedCategory, prefilledAnalysis);
        setToast({
          message: "Document scanned and asset added to your Digital Asset Vault.",
          type: "success"
        });
      } else {
        setTempFile(file);
        setValidationResult({
          isValid: false,
          missingFields: validation.missingFields,
          analysis: prefilledAnalysis
        });
        setToast({
          message: "Please fill in all required fields completely before saving to the vault.",
          type: "warning"
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const getFieldsForCategory = (cat: string) => {
    switch (cat) {
      case 'insurance':
        return [
          { key: 'provider', label: 'Provider', type: 'text', placeholder: 'e.g. LIC, Star Health' },
          { key: 'policyNumber', label: 'Policy Number', type: 'text', placeholder: 'e.g. POL-12345' },
          { key: 'nominee', label: 'Nominee', type: 'text', placeholder: 'e.g. Spouse, Son' },
          { key: 'coverageAmount', label: 'Coverage Amount', type: 'number', placeholder: 'e.g. 500000' },
          { key: 'importantDates', label: 'Expiry Date', type: 'text', placeholder: 'e.g. 2028-12-31' },
        ];
      case 'bank':
        return [
          { key: 'provider', label: 'Bank Name', type: 'text', placeholder: 'e.g. HDFC Bank, ICICI' },
          { key: 'accountNumber', label: 'Account Number', type: 'text', placeholder: 'e.g. 5010023456789' },
          { key: 'accountType', label: 'Account Type (Savings/Current)', type: 'text', placeholder: 'e.g. Savings' },
          { key: 'currentBalance', label: 'Current Balance', type: 'number', placeholder: 'e.g. 100000' },
          { key: 'nominee', label: 'Nominee', type: 'text', placeholder: 'e.g. Spouse, Son' },
        ];
      case 'property':
        return [
          { key: 'provider', label: 'Registry', type: 'text', placeholder: 'e.g. Sub-Registrar Office' },
          { key: 'policyNumber', label: 'Deed Number', type: 'text', placeholder: 'e.g. DEED-9988' },
          { key: 'estimatedPropertyValue', label: 'Estimated Property Value', type: 'number', placeholder: 'e.g. 7500000' },
          { key: 'ownerName', label: 'Owner Name', type: 'text', placeholder: 'e.g. John Doe' },
        ];
      case 'medical':
        return [
          { key: 'provider', label: 'Hospital/Doctor', type: 'text', placeholder: 'e.g. City Hospital, Dr. Smith' },
          { key: 'diagnosis', label: 'Diagnosis', type: 'text', placeholder: 'e.g. Type 2 Diabetes' },
          { key: 'medicines', label: 'Medicines', type: 'text', placeholder: 'e.g. Metformin 500mg' },
        ];
      case 'subscription':
        return [
          { key: 'provider', label: 'Provider Name', type: 'text', placeholder: 'e.g. Netflix, Spotify' },
          { key: 'importantDates', label: 'Renewal / Billing Date', type: 'text', placeholder: 'e.g. 2026-07-15' },
          { key: 'coverageAmount', label: 'Subscription Cost', type: 'number', placeholder: 'e.g. 199' },
          { key: 'monthlyCost', label: 'Monthly Cost', type: 'number', placeholder: 'e.g. 15' },
          { key: 'autoRenewal', label: 'Auto Renewal (Yes/No)', type: 'text', placeholder: 'e.g. Yes' },
        ];
      default:
        return [
          { key: 'provider', label: 'Provider', type: 'text', placeholder: 'e.g. Institution Name' },
        ];
    }
  };

  const fieldsToRender = getFieldsForCategory(selectedCategory);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <UploadCloud className="w-6 h-6 text-brand-400" /> Secure Document Upload Center
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Upload PDF scans of your certificates, medical reports, prescriptions, deeds, and bills. LifeVault AI extracts key details automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left/Middle: Drag-and-drop zone */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-card p-4 flex flex-wrap gap-2.5 items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select Category for Scan:</span>
            <div className="flex gap-1.5 flex-wrap">
              {['insurance', 'bank', 'property', 'medical', 'subscription'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    if (validationResult) {
                      const val = validateDocumentAnalysis(cat, validationResult.analysis);
                      setValidationResult({
                        isValid: val.isValid,
                        missingFields: val.missingFields,
                        analysis: validationResult.analysis
                      });
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors
                    ${selectedCategory === cat
                      ? 'bg-brand-600 border-brand-500 text-white shadow'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {validationResult ? (
            <div className="glass-card p-6 space-y-6 border border-amber-500/20 animate-fade-in">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-400 animate-pulse shrink-0" />
                  <div>
                    <h3 className="text-sm font-bold text-white">AI Document Verification</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Category: <span className="font-bold text-brand-400 uppercase">{selectedCategory}</span> | File: <span className="font-mono">{tempFile?.name}</span>
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setValidationResult(null);
                    setTempFile(null);
                  }}
                  className="p-1 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed bg-amber-500/5 p-3 rounded-xl border border-amber-500/10">
                To guarantee LifeVault's claims automation works during emergencies, documents in the <span className="font-bold text-brand-400 uppercase">{selectedCategory}</span> category require certain information. Please fill in the missing fields below.
              </p>

              {/* Grid of inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fieldsToRender.map(field => {
                  const isReq = isRequired(field.key);
                  const isPresent = !isEmpty(validationResult.analysis[field.key]);
                  
                  return (
                    <div key={field.key} className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                        <span>
                          {field.label} {isReq && <span className="text-rose-400">*</span>}
                        </span>
                        {isPresent ? (
                          <span className="text-[9px] text-emerald-400 font-semibold flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> Detected
                          </span>
                        ) : isReq ? (
                          <span className="text-[9px] text-rose-400 font-semibold flex items-center gap-0.5">
                            <AlertTriangle className="w-3 h-3" /> Missing
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-500">Optional</span>
                        )}
                      </label>
                      <input
                        type={field.type}
                        value={validationResult.analysis[field.key] !== undefined ? validationResult.analysis[field.key] : ''}
                        onChange={(e) => {
                          const val = field.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value;
                          handleFieldChange(field.key, val);
                        }}
                        className={`glass-input text-xs py-2 px-3.5 w-full ${!isPresent && isReq ? 'border-rose-500/30 hover:border-rose-500/50 focus:border-rose-500' : ''}`}
                        placeholder={field.placeholder}
                      />
                    </div>
                  );
                })}

                {/* Summary field */}
                <div className="space-y-1 col-span-full">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>
                      AI Document Summary {isRequired('summary') && <span className="text-rose-400">*</span>}
                    </span>
                    {validationResult.analysis.summary ? (
                      <span className="text-[9px] text-emerald-400 font-semibold flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Detected
                      </span>
                    ) : isRequired('summary') ? (
                      <span className="text-[9px] text-rose-400 font-semibold flex items-center gap-0.5">
                        <AlertTriangle className="w-3 h-3" /> Missing
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-500">Optional</span>
                    )}
                  </label>
                  <textarea
                    rows={3}
                    value={validationResult.analysis.summary || ''}
                    onChange={(e) => handleFieldChange('summary', e.target.value)}
                    className={`glass-input text-xs py-2 px-3.5 w-full resize-none ${!validationResult.analysis.summary && isRequired('summary') ? 'border-rose-500/30 hover:border-rose-500/50 focus:border-rose-500' : ''}`}
                    placeholder="Enter a brief summary of the document contents..."
                  />
                </div>
              </div>

              {/* Status indicator / warnings */}
              {!validationResult.isValid && (
                <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl flex items-start gap-2 text-rose-400 text-[11px] leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <div>
                    <span className="font-bold">Missing required information: </span>
                    {validationResult.missingFields.map(f => FIELD_LABELS[f] || f).join(', ')}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setValidationResult(null);
                    setTempFile(null);
                  }}
                  className="btn-secondary py-2 text-xs font-semibold"
                  disabled={isSavingAfterCorrection}
                >
                  Cancel Upload
                </button>
                <button
                  type="button"
                  onClick={handleSaveAfterCorrection}
                  disabled={!validationResult.isValid || isSavingAfterCorrection}
                  className="btn-primary py-2 text-xs font-semibold flex items-center gap-2"
                >
                  {isSavingAfterCorrection ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving to Vault...
                    </>
                  ) : (
                    <>
                      <FileCheck className="w-4 h-4" />
                      Save to Vault
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              className={`h-72 w-full rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all duration-300 relative overflow-hidden
                ${dragActive 
                  ? 'border-brand-500 bg-brand-500/5 shadow-2xl shadow-brand-500/10' 
                  : 'border-slate-800/80 bg-slate-900/10 hover:border-slate-700/60 hover:bg-slate-900/20'
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                className="hidden"
              />

              {uploading ? (
                <div className="space-y-4 animate-fade-in flex flex-col items-center">
                  <Loader2 className="w-12 h-12 text-brand-400 animate-spin" />
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-1.5 justify-center">
                      <BrainCircuit className="w-4.5 h-4.5 text-brand-400 animate-pulse" /> LifeVault AI Scanning...
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-1.5 max-w-xs leading-normal">
                      Parsing nominee names, policy schedules, values, and expiration dates. Hold secure.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-full bg-slate-900 text-brand-400 w-max mx-auto border border-slate-800 shadow-md">
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Drag & drop files to scan</h3>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Supports PDFs, Docs, and Images up to 25MB
                    </p>
                  </div>
                  <button 
                    type="button" 
                    className="btn-secondary py-2 text-xs font-semibold mx-auto"
                  >
                    Browse Secure Files
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Quick Instructions & Constraints */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div className="space-y-5">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-400 animate-pulse" /> AI Extraction & Validation
            </h3>
            
            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
              <span className="text-[9px] font-bold text-brand-400 uppercase tracking-widest block">Validation Constraints</span>
              <h4 className="text-[11px] font-bold text-white uppercase">{selectedCategory} Category Required Fields:</h4>
              
              <ul className="space-y-1.5 text-[11px] text-slate-300 mt-2">
                {selectedCategory === 'insurance' && (
                  <>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Provider:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Policy Number:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Nominee Name:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Coverage Amount:</strong> Required (&gt; 0)</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Expiry Date:</strong> Required</span></li>
                  </>
                )}
                {selectedCategory === 'bank' && (
                  <>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Bank Name:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Account Number:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Account Type:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Current Balance:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Nominee Name:</strong> Required</span></li>
                  </>
                )}
                {selectedCategory === 'property' && (
                  <>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Registry:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Deed Number:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Estimated Property Value:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Owner Name:</strong> Required</span></li>
                  </>
                )}
                {selectedCategory === 'medical' && (
                  <>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Hospital / Doctor Name:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Diagnosis:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Medicines:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>AI Summary:</strong> Required</span></li>
                  </>
                )}
                {selectedCategory === 'subscription' && (
                  <>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Provider Name:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Renewal / Billing Date:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Subscription Cost:</strong> Required (&gt; 0)</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Monthly Cost:</strong> Required</span></li>
                    <li className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0"></span><span><strong>Auto Renewal (Yes/No):</strong> Required</span></li>
                  </>
                )}
              </ul>
            </div>

            {/* AI WILL EXTRACT box */}
            <div className="p-3 bg-slate-950/60 border border-brand-500/10 rounded-xl space-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-brand-500/5 rounded-full blur-xl pointer-events-none" />
              <span className="text-[9px] font-bold text-brand-400 uppercase tracking-widest block">AI Will Extract</span>
              <ul className="space-y-1.5 text-[11px] text-slate-300 mt-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span><strong>Summary:</strong> Document analysis report</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span><strong>Key Dates:</strong> Expiration & renewal dates</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span><strong>Risks:</strong> Deceased legacy planning risks</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span><strong>Strengths:</strong> Active coverage & designated nominee</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span><strong>Recommendations:</strong> Estate readiness steps</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span><strong>Guidance:</strong> Actionable steps for claims handover</span>
                </li>
              </ul>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              When a document is uploaded, LifeVault AI analyzes the layout and extracts fields. The document is **saved to the vault only if all required constraints are met**. If fields are missing, you will be prompted to verify and fill them manually.
            </p>
          </div>
          <div className="pt-6">
            <button 
              onClick={() => setPage('analysis')}
              className="w-full btn-secondary text-brand-400 border-brand-500/20 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <span>Launch Doc Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Uploaded Documents List */}
      <div>
        <h3 className="text-sm font-bold text-slate-200 mb-4">Vault Document Manager ({documents.length})</h3>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-900 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-950/20">
                  <th className="py-4.5 px-6">File Name</th>
                  <th className="py-4.5 px-6">Category</th>
                  <th className="py-4.5 px-6">Size</th>
                  <th className="py-4.5 px-6">Upload Date</th>
                  <th className="py-4.5 px-6">AI Status</th>
                  <th className="py-4.5 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60 text-xs">
                {documents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-500">
                      No documents uploaded yet.
                    </td>
                  </tr>
                ) : (
                  documents.map(doc => {
                    const isExpanded = expandedDocId === doc.id;
                    const ext = doc.extractedData;
                    return (
                      <React.Fragment key={doc.id}>
                        <tr className="hover:bg-slate-900/10 transition-colors cursor-pointer" onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}>
                          <td className="py-3.5 px-6 font-semibold text-slate-200 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-brand-400" /> {doc.fileName}
                          </td>
                          <td className="py-3.5 px-6">
                            <span className="text-[9px] font-bold uppercase bg-slate-900 px-2 py-0.5 rounded text-slate-400">
                              {doc.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-slate-400">{doc.fileSize}</td>
                          <td className="py-3.5 px-6 text-slate-400">{doc.uploadedAt}</td>
                          <td className="py-3.5 px-6">
                            {doc.status === 'analyzed' ? (
                              <span 
                                className="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5 w-max"
                              >
                                <FileCheck className="w-3.5 h-3.5" /> Parsed & Verified
                              </span>
                            ) : doc.status === 'failed' ? (
                              <span className="text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5 w-max">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Extraction Failed
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold bg-brand-500/10 text-brand-400 border border-brand-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5 w-max">
                                <Loader2 className="w-3 h-3 animate-spin" /> Scanning file...
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-center">
                            <div className="flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                                className="p-1 text-slate-500 hover:text-brand-400 hover:bg-slate-950/40 rounded-lg transition-colors"
                                title="Toggle Details"
                              >
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm(`Delete document "${doc.fileName}"?`)) {
                                    deleteDocument(doc.id);
                                  }
                                }}
                                className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-950/10 rounded-lg transition-colors"
                                title="Delete Document"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-950/40 border-b border-slate-900/60" onClick={(e) => e.stopPropagation()}>
                            <td colSpan={6} className="py-5 px-8 space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Document Type</span>
                                  <span className="text-xs text-slate-200 font-semibold">{ext?.documentType || 'N/A'}</span>
                                </div>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Provider / Institution</span>
                                  <span className="text-xs text-slate-200 font-semibold">{ext?.provider || 'N/A'}</span>
                                </div>
                                {doc.category !== 'medical' && (
                                  <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">
                                      {doc.category === 'property' ? 'Deed Number' : doc.category === 'bank' ? 'Account Number' : 'Policy Number'}
                                    </span>
                                    <span className="text-xs text-slate-200 font-mono font-semibold">
                                      {doc.category === 'bank' ? ext?.accountNumber || ext?.policyNumber || 'N/A' : ext?.policyNumber || 'N/A'}
                                    </span>
                                  </div>
                                )}
                                {doc.category === 'bank' && (
                                  <>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Account Type</span>
                                      <span className="text-xs text-slate-200 font-semibold">{ext?.accountType || 'Savings'}</span>
                                    </div>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Current Balance</span>
                                      <span className="text-xs text-brand-400 font-mono font-semibold">
                                        {formatCurrency(ext?.currentBalance || ext?.coverageAmount || 0, ext?.currency_code || prefCurrency)}
                                      </span>
                                    </div>
                                  </>
                                )}
                                {doc.category === 'property' && (
                                  <>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Property Value</span>
                                      <span className="text-xs text-brand-400 font-mono font-semibold">
                                        {formatCurrency(ext?.estimatedPropertyValue || ext?.coverageAmount || 0, ext?.currency_code || prefCurrency)}
                                      </span>
                                    </div>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Owner Name</span>
                                      <span className="text-xs text-slate-200 font-semibold">{ext?.ownerName || 'N/A'}</span>
                                    </div>
                                  </>
                                )}
                                {doc.category === 'medical' && (
                                  <>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Diagnosis</span>
                                      <span className="text-xs text-rose-400 font-semibold">{ext?.diagnosis || 'N/A'}</span>
                                    </div>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Medicines</span>
                                      <span className="text-xs text-slate-200 font-semibold">{ext?.medicines || 'N/A'}</span>
                                    </div>
                                  </>
                                )}
                                {doc.category === 'subscription' && (
                                  <>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Monthly Cost</span>
                                      <span className="text-xs text-brand-400 font-mono font-semibold">
                                        {formatCurrency(ext?.monthlyCost || 0, ext?.currency_code || prefCurrency)}
                                      </span>
                                    </div>
                                    <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Auto Renewal</span>
                                      <span className="text-xs text-slate-200 font-semibold">{ext?.autoRenewal || 'No'}</span>
                                    </div>
                                  </>
                                )}
                                {['insurance', 'bank', 'subscription'].includes(doc.category) && (
                                  <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Nominee</span>
                                    <span className="text-xs text-emerald-400 font-semibold">{ext?.nominee || ext?.nomineeName || 'N/A'}</span>
                                  </div>
                                )}
                                {['insurance', 'subscription'].includes(doc.category) && (
                                  <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">
                                      {doc.category === 'subscription' ? 'Renewal Date' : 'Expiry Date'}
                                    </span>
                                    <span className="text-xs text-slate-200 font-semibold">{ext?.expiryDate || ext?.importantDates || 'N/A'}</span>
                                  </div>
                                )}
                                {doc.category === 'insurance' && (
                                  <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Coverage Amount</span>
                                    <span className="text-xs text-brand-400 font-mono font-semibold">
                                      {formatCurrency(ext?.coverageAmount || ext?.value || 0, ext?.currency_code || prefCurrency)}
                                    </span>
                                  </div>
                                )}
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Status</span>
                                  <span className="text-xs text-slate-200 font-semibold capitalize">{ext?.status || 'N/A'}</span>
                                </div>
                              </div>

                              {/* AI Extraction Legacy Report (Summary, Risks, Strengths, Recommendations, Guidance) */}
                              <div className="border border-brand-500/20 bg-brand-950/10 rounded-2xl p-4 space-y-4">
                                <h4 className="text-xs font-bold text-brand-400 uppercase tracking-widest flex items-center gap-1.5 border-b border-brand-500/15 pb-2">
                                  <BrainCircuit className="w-4.5 h-4.5 text-brand-400" /> AI Extraction Legacy Report
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1">
                                    <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider">Report Summary</span>
                                    <p className="text-xs text-slate-300 leading-relaxed">{ext?.summary || 'No summary available.'}</p>
                                  </div>
                                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5">
                                    <span className="text-[9px] text-rose-400 font-bold uppercase tracking-wider">Legacy Risks</span>
                                    <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                      {ext?.risks && ext.risks.length > 0 ? (
                                        ext.risks.map((r: string, i: number) => <li key={i}>{r}</li>)
                                      ) : (
                                        <li className="text-slate-500 list-none">No immediate legacy risks detected.</li>
                                      )}
                                    </ul>
                                  </div>
                                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5">
                                    <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">Strengths</span>
                                    <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                      {ext?.strengths && ext.strengths.length > 0 ? (
                                        ext.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)
                                      ) : (
                                        <li className="text-slate-500 list-none">No strengths noted.</li>
                                      )}
                                    </ul>
                                  </div>
                                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5">
                                    <span className="text-[9px] text-amber-400 font-bold uppercase tracking-wider">Recommendations</span>
                                    <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                      {ext?.recommendations && ext.recommendations.length > 0 ? (
                                        ext.recommendations.map((rec: string, i: number) => <li key={i}>{rec}</li>)
                                      ) : (
                                        <li className="text-slate-500 list-none">No recommendations available.</li>
                                      )}
                                    </ul>
                                  </div>
                                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl space-y-1.5 col-span-full">
                                    <span className="text-[9px] text-brand-400 font-bold uppercase tracking-wider">Claim Guidance & Handover Steps</span>
                                    <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                      {ext?.guidance && ext.guidance.length > 0 ? (
                                        ext.guidance.map((g: string, i: number) => <li key={i}>{g}</li>)
                                      ) : (
                                        <li className="text-slate-500 list-none">No guidance available.</li>
                                      )}
                                    </ul>
                                  </div>
                                </div>
                              </div>

                              <div className="flex gap-2.5 pt-2">
                                {doc.fileUrl && (
                                  <>
                                    <a
                                      href={doc.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-secondary py-1.5 px-3.5 text-[10px] font-bold flex items-center gap-1.5 border-slate-800 bg-slate-900/60"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>View</span>
                                    </a>
                                    <a
                                      href={doc.fileUrl}
                                      download={doc.fileName}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-secondary py-1.5 px-3.5 text-[10px] font-bold flex items-center gap-1.5 border-slate-800 bg-slate-900/60"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>Download</span>
                                    </a>
                                  </>
                                )}
                                <button
                                  onClick={() => {
                                    if (confirm(`Delete document "${doc.fileName}"?`)) {
                                      deleteDocument(doc.id);
                                    }
                                  }}
                                  className="btn-danger py-1.5 px-3.5 text-[10px] font-bold flex items-center gap-1.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900/90 border border-amber-500/30 backdrop-blur-md px-4 py-3.5 rounded-2xl shadow-2xl animate-fade-in max-w-sm">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
          </div>
          <div className="flex-1 space-y-0.5 text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Incomplete Details</h4>
            <p className="text-[10px] text-slate-300 leading-normal">{toast.message}</p>
          </div>
          <button 
            onClick={() => setToast(null)}
            className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
