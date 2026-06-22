import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  AlertTriangle,
  CheckCircle,
  FolderLock,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Asset } from '../lib/mockData';
import { CURRENCIES, formatCurrency } from '../lib/currency';

export const Vault: React.FC = () => {
  const { assets, addAsset, editAsset, deleteAsset, prefCurrency } = useApp();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

  // Form Fields
  const [category, setCategory] = useState<Asset['category']>('insurance');
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [valuationAmount, setValuationAmount] = useState<number | string>(0);
  const [currencyCode, setCurrencyCode] = useState<string>(prefCurrency);
  const [policyNumber, setPolicyNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [nomineeName, setNomineeName] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Custom Category Fields
  const [accountType, setAccountType] = useState('');
  const [currentBalance, setCurrentBalance] = useState<number | string>(0);
  const [estimatedPropertyValue, setEstimatedPropertyValue] = useState<number | string>(0);
  const [ownerName, setOwnerName] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState('');
  const [monthlyCost, setMonthlyCost] = useState<number | string>(0);
  const [autoRenewal, setAutoRenewal] = useState('');

  const handleOpenAdd = () => {
    setEditingAsset(null);
    setCategory('insurance');
    setName('');
    setProvider('');
    setValuationAmount(0);
    setCurrencyCode(prefCurrency);
    setPolicyNumber('');
    setExpiryDate('');
    setNomineeName('');
    setNotes('');
    setAccountType('');
    setCurrentBalance(0);
    setEstimatedPropertyValue(0);
    setOwnerName('');
    setDiagnosis('');
    setMedicines('');
    setMonthlyCost(0);
    setAutoRenewal('');
    setSaveError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setCategory(asset.category);
    setName(asset.name);
    setProvider(asset.provider);
    setValuationAmount(asset.valuation_amount !== undefined ? asset.valuation_amount : asset.value);
    setCurrencyCode(asset.currency_code || prefCurrency);
    setPolicyNumber(asset.policyNumber);
    setExpiryDate(asset.expiryDate || '');
    setNomineeName(asset.nomineeName || '');
    setNotes(asset.notes || '');

    // Populate custom fields
    setAccountType(asset.accountType || '');
    setCurrentBalance(asset.currentBalance !== undefined ? asset.currentBalance : 0);
    setEstimatedPropertyValue(asset.estimatedPropertyValue !== undefined ? asset.estimatedPropertyValue : 0);
    setOwnerName(asset.ownerName || '');
    setDiagnosis(asset.diagnosis || '');
    setMedicines(asset.medicines || '');
    setMonthlyCost(asset.monthlyCost !== undefined ? asset.monthlyCost : 0);
    setAutoRenewal(asset.autoRenewal || '');

    setModalOpen(true);
  };

  // Handle query parameter trigger (e.g. ?edit=assetId)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId) {
      const asset = assets.find(a => a.id === editId);
      if (asset) {
        const timer = setTimeout(() => {
          handleOpenEdit(asset);
        }, 0);
        // Clear param so modal does not reopen
        window.history.replaceState({}, document.title, window.location.pathname);
        return () => clearTimeout(timer);
      }
    }
  }, [assets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(valuationAmount);
    if (isNaN(amountNum) || amountNum < 0) {
      setSaveError('Please enter a valid numeric valuation amount.');
      return;
    }

    const assetPayload = {
      category,
      name,
      provider,
      value: amountNum,
      valuation_amount: amountNum,
      currency_code: currencyCode,
      policyNumber,
      expiryDate,
      nomineeName,
      status: 'active' as const,
      notes,
      accountType,
      currentBalance: Number(currentBalance),
      estimatedPropertyValue: Number(estimatedPropertyValue),
      ownerName,
      diagnosis,
      medicines,
      monthlyCost: Number(monthlyCost),
      autoRenewal
    };

    setIsSaving(true);
    setSaveError(null);
    try {
      if (editingAsset) {
        await editAsset({ ...assetPayload, id: editingAsset.id });
      } else {
        await addAsset(assetPayload);
      }
      setModalOpen(false);
    } catch (err: any) {
      console.error('Failed to save asset:', err);
      setSaveError(err?.message || 'Failed to save asset. Please check the backend is running.');
    } finally {
      setIsSaving(false);
    }
  };

  const categoriesList = [
    { id: 'all', name: 'All Assets' },
    { id: 'insurance', name: 'Insurances' },
    { id: 'bank', name: 'Banks' },
    { id: 'investment', name: 'Investments' },
    { id: 'loan', name: 'Loans' },
    { id: 'property', name: 'Properties' },
    { id: 'subscription', name: 'Subscriptions' },
    { id: 'medical', name: 'Medical' },
  ];

  // Filtering
  const filteredAssets = assets.filter(asset => {
    const matchesCategory = activeTab === 'all' || asset.category === activeTab;
    const matchesSearch = asset.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          asset.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          asset.policyNumber.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <FolderLock className="w-6 h-6 text-brand-400" /> Digital Asset Vault
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Store and update details of all your assets to make them easily queryable for nominees.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="btn-primary py-2.5 text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Asset File</span>
        </button>
      </div>

      {/* Navigation Tabs and Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 no-scrollbar">
          {categoriesList.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl border shrink-0 transition-colors
                ${activeTab === cat.id
                  ? 'bg-brand-600 border-brand-500 text-white shadow-md'
                  : 'bg-slate-900/40 border-slate-900 text-slate-400 hover:text-white hover:bg-slate-900/60'
                }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search vault files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input pl-10 py-2.5 text-xs"
          />
        </div>
      </div>

      {/* Asset Table List */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-900 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-950/20">
                <th className="py-4.5 px-6">Asset Details</th>
                <th className="py-4.5 px-6">Asset Category</th>
                <th className="py-4.5 px-6">Policy / A/C No.</th>
                <th className="py-4.5 px-6">Registered Nominee</th>
                <th className="py-4.5 px-6 text-right">Valuation</th>
                <th className="py-4.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60 text-xs">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-500 text-sm">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <FolderLock className="w-10 h-10 text-slate-700" />
                      <p className="text-slate-300 font-bold">No assets added.</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto leading-normal">
                        Register your term life policies, health records, banking details, real estate titles, or recurring subscriptions to build your emergency plan.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                 filteredAssets.map(asset => (
                  <React.Fragment key={asset.id}>
                    <tr 
                      className="hover:bg-slate-900/20 transition-colors cursor-pointer"
                      onClick={() => setExpandedAssetId(expandedAssetId === asset.id ? null : asset.id)}
                    >
                      {/* Details */}
                      <td className="py-4 px-6">
                        <p className="font-bold text-slate-200">{asset.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{asset.provider}</p>
                      </td>
                      {/* Category */}
                      <td className="py-4 px-6">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-900 text-slate-400 px-2.5 py-1 rounded-lg">
                          {asset.category}
                        </span>
                      </td>
                      {/* Number */}
                      <td className="py-4 px-6 text-slate-400 font-mono">
                        {asset.policyNumber || 'N/A'}
                      </td>
                      {/* Nominee */}
                      <td className="py-4 px-6">
                        {asset.category !== 'medical' ? (
                          asset.nomineeName ? (
                            <span className="text-emerald-400 flex items-center gap-1.5 font-medium">
                              <CheckCircle className="w-3.5 h-3.5 shrink-0" /> {asset.nomineeName}
                            </span>
                          ) : (
                            <span className="text-amber-500 flex items-center gap-1.5 font-bold animate-pulse">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Missing Nominee
                            </span>
                          )
                        ) : (
                          <span className="text-slate-500">N/A (Medical)</span>
                        )}
                      </td>
                      {/* Value */}
                      <td className={`py-4 px-6 text-right font-bold font-mono
                        ${(asset.valuation_amount || asset.value) > 0 
                          ? 'text-slate-100' 
                          : (asset.valuation_amount || asset.value) < 0 
                            ? 'text-rose-400' 
                            : 'text-slate-500'}`}
                      >
                        {formatCurrency(asset.valuation_amount !== undefined ? asset.valuation_amount : asset.value, asset.currency_code)}
                      </td>
                      {/* Actions */}
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEdit(asset)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            title="Edit File"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete "${asset.name}"?`)) {
                                deleteAsset(asset.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 transition-colors"
                            title="Delete File"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedAssetId === asset.id && (
                      <tr className="bg-slate-950/40 border-b border-slate-900/60 font-sans" onClick={(e) => e.stopPropagation()}>
                        <td colSpan={6} className="py-5 px-8 space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                            {asset.category === 'bank' && (
                              <>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Account Type</span>
                                  <span className="text-xs text-slate-200 font-semibold">{asset.accountType || 'Savings'}</span>
                                </div>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Current Balance</span>
                                  <span className="text-xs text-brand-400 font-mono font-semibold">
                                    {formatCurrency(asset.currentBalance !== undefined ? asset.currentBalance : asset.value, asset.currency_code)}
                                  </span>
                                </div>
                              </>
                            )}
                            {asset.category === 'property' && (
                              <>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Property Value</span>
                                  <span className="text-xs text-brand-400 font-mono font-semibold">
                                    {formatCurrency(asset.estimatedPropertyValue !== undefined ? asset.estimatedPropertyValue : asset.value, asset.currency_code)}
                                  </span>
                                </div>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Owner Name</span>
                                  <span className="text-xs text-slate-200 font-semibold">{asset.ownerName || 'N/A'}</span>
                                </div>
                              </>
                            )}
                            {asset.category === 'medical' && (
                              <>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl col-span-2">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Diagnosis</span>
                                  <span className="text-xs text-rose-400 font-semibold">{asset.diagnosis || 'N/A'}</span>
                                </div>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl col-span-2">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Medicines</span>
                                  <span className="text-xs text-slate-200 font-semibold">{asset.medicines || 'N/A'}</span>
                                </div>
                              </>
                            )}
                            {asset.category === 'subscription' && (
                              <>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Monthly Cost</span>
                                  <span className="text-xs text-brand-400 font-mono font-semibold">
                                    {formatCurrency(asset.monthlyCost || 0, asset.currency_code)}
                                  </span>
                                </div>
                                <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                  <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Auto Renewal</span>
                                  <span className="text-xs text-slate-200 font-semibold">{asset.autoRenewal || 'No'}</span>
                                </div>
                              </>
                            )}
                            {asset.category === 'insurance' && (
                              <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Coverage Amount</span>
                                <span className="text-xs text-brand-400 font-mono font-semibold">
                                  {formatCurrency(asset.valuation_amount !== undefined ? asset.valuation_amount : asset.value, asset.currency_code)}
                                </span>
                              </div>
                            )}
                            {['insurance', 'subscription'].includes(asset.category) && (
                              <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">
                                  {asset.category === 'subscription' ? 'Renewal Date' : 'Expiry Date'}
                                </span>
                                <span className="text-xs text-slate-200 font-semibold">{asset.expiryDate || 'N/A'}</span>
                              </div>
                            )}
                            {asset.category !== 'medical' && (
                              <div className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-xl">
                                <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Nominee</span>
                                <span className="text-xs text-emerald-400 font-semibold">{asset.nomineeName || 'N/A'}</span>
                              </div>
                            )}
                          </div>
                          {asset.notes && (
                            <div className="p-3 bg-slate-950/80 border border-slate-900 rounded-xl space-y-1">
                              <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold">Notes / Storage Location</span>
                              <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{asset.notes}</p>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal Drawer */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="w-full max-w-lg glass-card border-slate-800 shadow-2xl p-6 relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-500 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white mb-6">
              {editingAsset ? 'Edit Registered Asset' : 'Register New Asset Entry'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Asset Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Asset['category'])}
                    className="glass-input text-xs py-2 px-3.5"
                  >
                    <option value="insurance">Insurance Policy</option>
                    <option value="bank">Bank Account</option>
                    <option value="investment">Investment Portfolio</option>
                    <option value="loan">Loan / Liability</option>
                    <option value="property">Property Deed</option>
                    <option value="subscription">Cloud Subscription</option>
                    <option value="medical">Medical Ledger</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Valuation</label>
                  <div className="flex gap-2">
                    <select
                      value={currencyCode}
                      onChange={(e) => setCurrencyCode(e.target.value)}
                      className="glass-input text-xs py-2 px-2.5 w-24 shrink-0 bg-slate-950 border border-slate-800 rounded-xl"
                    >
                      {CURRENCIES.map(curr => (
                        <option key={curr.code} value={curr.code}>
                          {curr.code} ({curr.symbol})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="any"
                      value={valuationAmount}
                      onChange={(e) => setValuationAmount(e.target.value)}
                      className="glass-input text-xs py-2 px-3.5 flex-1"
                      placeholder="Amount (e.g. 500000)"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Asset Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="glass-input text-xs py-2 px-3.5"
                    placeholder="e.g. Term Life Insurance"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Institution / Provider</label>
                  <input
                    type="text"
                    required
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="glass-input text-xs py-2 px-3.5"
                    placeholder="e.g. Provider Name, Bank Name"
                  />
                </div>
              </div>

              {/* Category-specific fields */}
              {category === 'insurance' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Policy Number</label>
                      <input
                        type="text"
                        required
                        value={policyNumber}
                        onChange={(e) => setPolicyNumber(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. POL-12345"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expiry Date</label>
                      <input
                        type="date"
                        required
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nominee Name</label>
                    <input
                      type="text"
                      required
                      value={nomineeName}
                      onChange={(e) => setNomineeName(e.target.value)}
                      className="glass-input text-xs py-2 px-3.5"
                      placeholder="e.g. Jane Doe (Spouse)"
                    />
                  </div>
                </>
              )}

              {category === 'bank' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account Number</label>
                      <input
                        type="text"
                        required
                        value={policyNumber}
                        onChange={(e) => setPolicyNumber(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. 5010023456789"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account Type</label>
                      <select
                        value={accountType}
                        onChange={(e) => setAccountType(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                      >
                        <option value="">Select Type</option>
                        <option value="Savings">Savings</option>
                        <option value="Current">Current</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Balance</label>
                      <input
                        type="number"
                        required
                        value={currentBalance}
                        onChange={(e) => {
                          setCurrentBalance(e.target.value);
                          setValuationAmount(e.target.value); // Sync valuation too!
                        }}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. 100000"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nominee Name</label>
                      <input
                        type="text"
                        required
                        value={nomineeName}
                        onChange={(e) => setNomineeName(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. Jane Doe (Spouse)"
                      />
                    </div>
                  </div>
                </>
              )}

              {category === 'property' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Deed Number</label>
                      <input
                        type="text"
                        required
                        value={policyNumber}
                        onChange={(e) => setPolicyNumber(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. DEED-9988"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Owner Name</label>
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. John Doe"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estimated Property Value</label>
                    <input
                      type="number"
                      required
                      value={estimatedPropertyValue}
                      onChange={(e) => {
                        setEstimatedPropertyValue(e.target.value);
                        setValuationAmount(e.target.value); // Sync valuation too!
                      }}
                      className="glass-input text-xs py-2 px-3.5"
                      placeholder="e.g. 7500000"
                    />
                  </div>
                </>
              )}

              {category === 'medical' && (
                <>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Diagnosis</label>
                    <input
                      type="text"
                      required
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      className="glass-input text-xs py-2 px-3.5"
                      placeholder="e.g. Type 2 Diabetes"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Medicines</label>
                    <textarea
                      required
                      value={medicines}
                      onChange={(e) => setMedicines(e.target.value)}
                      className="glass-input text-xs py-2 px-3.5 h-16 resize-none"
                      placeholder="e.g. Metformin 500mg, Aspirin 75mg"
                    />
                  </div>
                </>
              )}

              {category === 'subscription' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Monthly Cost</label>
                      <input
                        type="number"
                        required
                        value={monthlyCost}
                        onChange={(e) => {
                          setMonthlyCost(e.target.value);
                          setValuationAmount(Number(e.target.value) * 12); // Valuation is annual cost
                        }}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. 15"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Auto Renewal</label>
                      <select
                        value={autoRenewal}
                        onChange={(e) => setAutoRenewal(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                      >
                        <option value="">Select Auto Renewal</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Renewal / Billing Date</label>
                    <input
                      type="date"
                      required
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="glass-input text-xs py-2 px-3.5"
                    />
                  </div>
                </>
              )}

              {/* Default generic fields for other categories (investment, loan, etc) */}
              {!['insurance', 'bank', 'property', 'medical', 'subscription'].includes(category) && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account / Policy No.</label>
                      <input
                        type="text"
                        value={policyNumber}
                        onChange={(e) => setPolicyNumber(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                        placeholder="e.g. BS-4491-002"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expiry / Renewal Date</label>
                      <input
                        type="date"
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="glass-input text-xs py-2 px-3.5"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Registered Beneficiary / Nominee Name</label>
                    <input
                      type="text"
                      value={nomineeName}
                      onChange={(e) => setNomineeName(e.target.value)}
                      className="glass-input text-xs py-2 px-3.5"
                      placeholder="e.g. Jane Doe (Spouse)"
                    />
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Heir Notes & Storage Location</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="glass-input text-xs py-2 px-3.5 h-16 resize-none"
                  placeholder="Where is the physical copy stored? Passcodes?"
                />
              </div>

              {saveError && (
                <div className="text-xs text-rose-400 bg-rose-950/30 border border-rose-500/30 rounded-xl px-3 py-2">
                  ⚠️ {saveError}
                </div>
              )}

              <div className="flex gap-3 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={isSaving}
                  className="btn-secondary py-2 px-4 text-xs font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary py-2 px-5 text-xs font-semibold disabled:opacity-60 flex items-center gap-2"
                >
                  {isSaving && (
                    <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                  )}
                  <span>{isSaving ? 'Saving...' : editingAsset ? 'Save Asset Details' : 'Register Asset'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
