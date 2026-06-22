import { Asset, Document, Contact, SimulatorInput, MedicalProfile } from './mockData';
import { formatCurrency, convertCurrency } from './currency';

const isLifeInsuranceAsset = (a: Asset) => 
  a.category === 'insurance' && (
    a.name.toLowerCase().includes('life') ||
    a.name.toLowerCase().includes('term') ||
    a.name.toLowerCase().includes('lic') ||
    a.name.toLowerCase().includes('endowment') ||
    a.name.toLowerCase().includes('wholelife') ||
    a.name.toLowerCase().includes('whole life') ||
    a.name.toLowerCase().includes('death')
  );

export interface Alert {
  id: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  field: string;
  assetId?: string;
  actionLabel: string;
  actionUrl: string;
}

export interface SecurityScoreReport {
  score: number;
  breakdown: {
    savingsScore: number;     // max 20
    insuranceScore: number;   // max 20
    nomineeScore: number;     // max 20
    healthScore: number;      // max 20
    completenessScore: number;// max 20
  };

  recommendations: string[];
}


export interface EmergencyReadinessReport {
  score: number;
  level: 'SECURE' | 'GUARDED' | 'VULNERABLE';
  breakdown: {
    contactsScore: number;   // max 35
    insuranceScore: number;  // max 30
    documentsScore: number;  // max 35
  };
}

export interface FinancialRiskReport {
  score: number;
  level: 'Low' | 'Medium' | 'High';
  insights: string[];
}

export interface FamilyReadinessReport {
  score: number;
  strengths: string[];
  risks: string[];
  recommendations: string[];
  breakdown: {
    contactsScore: number;
    insuranceScore: number;
    documentsScore: number;
  };
  financialStatus: {
    insuranceAvailable: boolean;
    assetsRegistered: boolean;
    loansTracked: boolean;
  };
  healthcareStatus: {
    medicalRecordsAvailable: boolean;
    doctorInformationAvailable: boolean;
    healthInsuranceAvailable: boolean;
    medicalProfile: MedicalProfile;
  };
  emergencyGuidance: string[];
}

const extractCurrencyCode = (text: string, defaultCurrency: string): string => {
  const clean = text.toLowerCase();
  if (clean.includes('₹') || clean.includes('inr') || clean.includes('rupee')) return 'INR';
  if (clean.includes('€') || clean.includes('eur') || clean.includes('euro')) return 'EUR';
  if (clean.includes('£') || clean.includes('gbp') || clean.includes('pound')) return 'GBP';
  if (clean.includes('د.إ') || clean.includes('aed') || clean.includes('dirham')) return 'AED';
  if (clean.includes('c$') || clean.includes('cad')) return 'CAD';
  if (clean.includes('a$') || clean.includes('aud')) return 'AUD';
  if (clean.includes('s$') || clean.includes('sgd')) return 'SGD';
  if (clean.includes('¥') || clean.includes('jpy') || clean.includes('yen')) return 'JPY';
  if (clean.includes('$') || clean.includes('usd') || clean.includes('dollar')) return 'USD';
  return defaultCurrency;
};

export const aiEngine = {
  // Simulated Doc Analyzer
  analyzeDocument(fileName: string, fileText: string, category: string, prefCurrency: string): Partial<Document['extractedData']> | null {
    const cleanText = (fileText || '').replace(/\s+/g, ' ');
    const combinedSource = `${fileName} ${cleanText}`;
    
    // 1. Extract Provider Name
    let provider = '';
    const providerRegexes = [
      /(?:provider|insurance|bank|company|institution|issuer|carrier|issued by|underwriter)\s*[:-]?\s*([a-zA-Z0-9\s&]{3,30})/i,
      /([a-zA-Z0-9\s&]{3,25})\s*(?:insurance|mutual|health|wealth|securities|associates|bank|financial|group)/i
    ];
    for (const regex of providerRegexes) {
      const match = combinedSource.match(regex);
      if (match && match[1]) {
        provider = match[1].trim();
        break;
      }
    }
    
    if (!provider) {
      const cleanName = fileName.replace(/\.[^/.]+$/, "").replace(/_/g, " ").replace(/-/g, " ");
      const nameParts = cleanName.split(' ');
      if (nameParts.length > 0) {
        const commonWords = ['policy', 'statement', 'deed', 'contract', 'medical', 'insurance', 'bank', 'property', 'subscription', 'doc', 'pdf', 'upload', 'file'];
        const possibleProvider = nameParts.find(p => p.length > 2 && !commonWords.includes(p.toLowerCase()));
        if (possibleProvider) {
          provider = possibleProvider.charAt(0).toUpperCase() + possibleProvider.slice(1);
        }
      }
    }

    // 2. Extract Policy / Account Number
    let policyNumber = '';
    const policyRegexes = [
      /(?:policy|account|account\s*number|policy\s*number|acct|acct\s*no|a\/c|a\/c\s*no|ref|reference|id)\s*[-:#]?\s*([A-Za-z0-9-]{5,20})/i,
      /\b([A-Za-z0-9-]{6,15})\b/
    ];
    for (const regex of policyRegexes) {
      const match = combinedSource.match(regex);
      if (match && match[1]) {
        policyNumber = match[1].trim();
        break;
      }
    }
    
    // 3. Extract Nominee Name
    let nomineeName = '';
    const nomineeRegexes = [
      /(?:nominee|beneficiary|heir|primary nominee|claimant|successor|in favor of)\s*[:-]?\s*([a-zA-Z\s]{3,30})/i,
      /(?:nominate|bequeath\s*to)\s*([a-zA-Z\s]{3,30})/i
    ];
    for (const regex of nomineeRegexes) {
      const match = combinedSource.match(regex);
      if (match && match[1]) {
        nomineeName = match[1].trim();
        break;
      }
    }

    // 4. Extract Valuation / Coverage Amount
    let value: number | undefined;
    const valueRegexes = [
      /(?:valuation|value|coverage|amount|balance|sum\s*assured|assured|payout|premium|debit|credit|cost)\s*[:-]?\s*(?:[$0-9,₹€£د.إA-Z]{1,5})?\s*([\d,]+(?:\.\d{2})?)/i,
      /([\d,]+(?:\.\d{2})?)\s*(?:usd|inr|eur|gbp|aed|cad|aud|sgd|jpy)/i,
      /\b\$?([\d,]{3,10})\b/
    ];
    for (const regex of valueRegexes) {
      const match = combinedSource.match(regex);
      if (match && match[1]) {
        const parsedVal = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(parsedVal) && parsedVal > 0) {
          value = parsedVal;
          break;
        }
      }
    }

    // 5. Extract Expiry / Renewal Date
    let expiryDate = '';
    const dateRegexes = [
      /(?:expiry|expires|expiry\s*date|expiration|renewal|renewal\s*date|valid\s*till|valid\s*until)\s*[:-]?\s*(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4}|\w{3,9}\s+\d{1,2},?\s+\d{4})/i
    ];
    for (const regex of dateRegexes) {
      const match = combinedSource.match(regex);
      if (match && match[1]) {
        expiryDate = match[1].trim();
        break;
      }
    }
    
    if (expiryDate) {
      try {
        const d = new Date(expiryDate);
        if (!isNaN(d.getTime())) {
          expiryDate = d.toISOString().split('T')[0];
        }
      } catch {
        // ignore date normalization errors
      }
    }

    // 6. Medical Extraction (Simulated AI)
    let diseases: string[] = [];
    let diagnosisDates: string[] = [];
    let doctorNames: string[] = [];
    let hospitalNames: string[] = [];
    let medications: string[] = [];
    let allergies: string[] = [];
    let bloodGroup = '';
    let healthInsuranceDetails = '';

    const isMedical = category === 'medical' || /(medical|health|report|prescription|discharge|diagnostic|certificate|lab|cardiology)/i.test(combinedSource);
    
    if (isMedical) {
      const extractMulti = (regex: RegExp) => {
        const matches = [...combinedSource.matchAll(regex)];
        return matches.map(m => m[1].trim()).filter(Boolean);
      };

      const diseaseMatches = extractMulti(/(?:disease|condition|diagnosis)\s*[:-]?\s*([a-zA-Z0-9\s]{3,30})(?:\n|\r|,|\.|$)/gi);
      if (diseaseMatches.length) diseases = [...new Set(diseaseMatches)];

      const dateMatch = combinedSource.match(/(?:diagnosed|diagnosis date|date)\s*[:-]?\s*(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4}|\w{3,9}\s+\d{1,2},?\s+\d{4})/i);
      if (dateMatch) diagnosisDates.push(dateMatch[1].trim());

      const drMatches = extractMulti(/(?:doctor|dr\.|physician|consultant)\s*[:-]?\s*([a-zA-Z\s\.]{3,30})(?:\n|\r|,|\.|$)/gi);
      if (drMatches.length) doctorNames = [...new Set(drMatches)];

      const hospMatches = extractMulti(/(?:hospital|clinic|center|institute)\s*[:-]?\s*([a-zA-Z\s]{3,40})(?:\n|\r|,|\.|$)/gi);
      if (hospMatches.length) hospitalNames = [...new Set(hospMatches)];

      const medMatches = extractMulti(/(?:medication|prescription|drug)\s*[:-]?\s*([a-zA-Z0-9\s]{3,30})(?:\n|\r|,|\.|$)/gi);
      if (medMatches.length) medications = [...new Set(medMatches)];

      const allergyMatches = extractMulti(/(?:allergy|allergies)\s*[:-]?\s*([a-zA-Z\s]{3,30})(?:\n|\r|,|\.|$)/gi);
      if (allergyMatches.length) allergies = [...new Set(allergyMatches)];

      const bgMatch = combinedSource.match(/(?:blood group|blood type)\s*[:-]?\s*(A|B|AB|O)[+-]/i);
      if (bgMatch) bloodGroup = bgMatch[0].replace(/(?:blood group|blood type)\s*[:-]?\s*/i, '').trim();

      const insMatch = combinedSource.match(/(?:health insurance|tpa|policy name)\s*[:-]?\s*([a-zA-Z0-9\s]{3,40})(?:\n|\r|,|\.|$)/i);
      if (insMatch) healthInsuranceDetails = insMatch[1].trim();

      // Fallbacks if some things weren't found but file name implies it
      if (fileName.toLowerCase().includes('cardiology') && diseases.length === 0) diseases.push('Heart Disease');
      if (fileName.toLowerCase().includes('diabetes') && diseases.length === 0) diseases.push('Diabetes');
    }

    // Check if extraction fails
    if (!provider && !policyNumber && value === undefined) {
      return null;
    }

    const docCurrency = extractCurrencyCode(combinedSource, prefCurrency);
    const summary = `Parsed document for ${category} successfully. Provider: ${provider || 'Information not detected'}, Ref: ${policyNumber || 'Information not detected'}, Value: ${value !== undefined ? formatCurrency(value, docCurrency) : 'Information not detected'}.`;

    return {
      provider: provider || '',
      policyNumber: policyNumber || '',
      nomineeName: nomineeName || '',
      value: value || undefined,
      currency_code: docCurrency,
      expiryDate: expiryDate || '',
      summary,
      ...(isMedical && {
        diseases,
        diagnosisDates,
        doctorNames,
        hospitalNames,
        medications,
        allergies,
        bloodGroup,
        healthInsuranceDetails
      })
    };
  },

  buildMedicalProfile(documents: Document[]): MedicalProfile {
    const profile: MedicalProfile = {
      diseases: [],
      diagnosisDates: [],
      doctorNames: [],
      hospitalNames: [],
      medications: [],
      allergies: [],
      bloodGroup: '',
      healthInsuranceDetails: ''
    };

    documents.filter(d => d.status === 'analyzed' && d.extractedData).forEach(doc => {
      const data = doc.extractedData!;
      if (data.diseases) profile.diseases.push(...data.diseases);
      if (data.diagnosisDates) profile.diagnosisDates.push(...data.diagnosisDates);
      if (data.doctorNames) profile.doctorNames.push(...data.doctorNames);
      if (data.hospitalNames) profile.hospitalNames.push(...data.hospitalNames);
      if (data.medications) profile.medications.push(...data.medications);
      if (data.allergies) profile.allergies.push(...data.allergies);
      if (data.bloodGroup && !profile.bloodGroup) profile.bloodGroup = data.bloodGroup;
      if (data.healthInsuranceDetails && !profile.healthInsuranceDetails) profile.healthInsuranceDetails = data.healthInsuranceDetails;
    });

    profile.diseases = [...new Set(profile.diseases)];
    profile.diagnosisDates = [...new Set(profile.diagnosisDates)];
    profile.doctorNames = [...new Set(profile.doctorNames)];
    profile.hospitalNames = [...new Set(profile.hospitalNames)];
    profile.medications = [...new Set(profile.medications)];
    profile.allergies = [...new Set(profile.allergies)];

    return profile;
  },

  // Missing Document & Nominee Detector
  detectAlerts(assets: Asset[], contacts: Contact[]): Alert[] {
    const alerts: Alert[] = [];

    // Check emergency contacts
    const hasEmergencyContact = contacts.some(c => c.isEmergencyContact);
    if (!hasEmergencyContact) {
      alerts.push({
        id: 'alt_contact',
        type: 'critical',
        message: 'No designated Emergency Contacts found. Set up trusted people who can access your records in emergency mode.',
        field: 'emergency_contact',
        actionLabel: 'Assign Contact',
        actionUrl: '/settings'
      });
    }

    // Check key asset categories exist
    const hasInsurance = assets.some(a => a.category === 'insurance');
    if (!hasInsurance) {
      alerts.push({
        id: 'alt_ins_missing',
        type: 'critical',
        message: 'No insurance policies registered. Families are highly vulnerable without Life or Health cover.',
        field: 'insurance',
        actionLabel: 'Add Policy',
        actionUrl: '/vault'
      });
    } else {
      const hasLife = assets.some(isLifeInsuranceAsset);
      if (!hasLife) {
        alerts.push({
          id: 'alt_life_missing',
          type: 'warning',
          message: 'Missing Life Insurance policy. Protect dependents from outstanding loans & income loss.',
          field: 'insurance',
          actionLabel: 'Register Life Cover',
          actionUrl: '/vault'
        });
      }
      const hasHealth = assets.some(a => a.category === 'insurance' && a.name.toLowerCase().includes('health'));
      if (!hasHealth) {
        alerts.push({
          id: 'alt_health_missing',
          type: 'warning',
          message: 'Missing Health Insurance details. High medical bills present immediate cash flow risks.',
          field: 'insurance',
          actionLabel: 'Register Health Cover',
          actionUrl: '/vault'
        });
      }
    }

    // Check nominees on active assets
    assets.forEach(asset => {
      if (['insurance', 'bank', 'investment', 'property'].includes(asset.category)) {
        if (!asset.nomineeName) {
          alerts.push({
            id: `alt_nominee_${asset.id}`,
            type: 'warning',
            message: `Missing Nominee / Beneficiary for "${asset.name}" (${asset.provider}). Legal inheritance will be highly complicated without a nominee.`,
            field: 'nominee',
            assetId: asset.id,
            actionLabel: 'Edit Asset',
            actionUrl: `/vault?edit=${asset.id}`
          });
        }
      }
    });

    // Check medical ledger
    const hasMedical = assets.some(a => a.category === 'medical');
    if (!hasMedical) {
      alerts.push({
        id: 'alt_med_missing',
        type: 'info',
        message: 'No health records or medical ledgers found. Consider uploading vaccinations or doctor emergency details.',
        field: 'medical',
        actionLabel: 'Add Health Log',
        actionUrl: '/vault'
      });
    }

    return alerts;
  },

  // Calculate Family Security Score
  calculateSecurityScore(assets: Asset[], contacts: Contact[], sim: SimulatorInput, docs: Document[], prefCurrency: string): SecurityScoreReport {
    const alerts = this.detectAlerts(assets, contacts);

    // 1. Savings Score (Max 20 points)
    // Target: Savings should cover at least 6 months of (expenses + EMIs)
    const monthlyExpenses = sim.expenses + sim.emis;
    const targetSavings = monthlyExpenses * 6;
    let savingsScore = 0;
    if (monthlyExpenses > 0) {
      const savingsRatio = sim.savings / targetSavings;
      savingsScore = Math.min(20, Math.round(savingsRatio * 20));
    } else {
      savingsScore = 20;
    }

    // 2. Insurance Score (Max 20 points)
    // Target: Active Life Insurance cover should be at least 10x annual expenses OR > 500,000
    const annualExpenses = monthlyExpenses * 12;
    const targetInsurance = Math.max(convertCurrency(500000, 'USD', prefCurrency), annualExpenses * 10);
    const lifeInsuranceValue = assets
      .filter(isLifeInsuranceAsset)
      .reduce((sum, current) => {
        const amount = current.valuation_amount !== undefined ? current.valuation_amount : current.value;
        const originalCurrency = current.currency_code || 'USD';
        return sum + convertCurrency(amount, originalCurrency, prefCurrency);
      }, 0);

    let insuranceScore = 0;
    if (lifeInsuranceValue >= targetInsurance) {
      insuranceScore = 20;
    } else if (lifeInsuranceValue > 0) {
      insuranceScore = Math.min(20, Math.round((lifeInsuranceValue / targetInsurance) * 20));
    }

    // 3. Nominee Score (Max 20 points)
    // Percentage of eligible assets (bank, insurance, property, investment) that have a nominee assigned
    const eligibleAssets = assets.filter(a => ['insurance', 'bank', 'investment', 'property'].includes(a.category));
    let nomineeScore = 20;
    if (eligibleAssets.length > 0) {
      const nomineeCount = eligibleAssets.filter(a => !!a.nomineeName).length;
      nomineeScore = Math.round((nomineeCount / eligibleAssets.length) * 20);
    }

    // 4. Health & Contact Score (Max 20 points)
    // Having active health insurance (10 points) + emergency contact assigned (10 points)
    const hasHealth = assets.some(a => a.category === 'insurance' && a.name.toLowerCase().includes('health'));
    const hasEmergency = contacts.some(c => c.isEmergencyContact);
    const healthScore = (hasHealth ? 10 : 0) + (hasEmergency ? 10 : 0);

    // 5. Document Completeness Score (Max 20 points)
    // Percentage of eligible assets that have a corresponding scanned/analyzed document
    const coreAssets = assets.filter(a => ['insurance', 'bank', 'investment', 'property', 'medical'].includes(a.category));
    let completenessScore = 20;
    if (coreAssets.length > 0) {
      const matchedCount = coreAssets.filter(asset =>
        docs.some(d => d.category === asset.category && d.status === 'analyzed')
      ).length;
      completenessScore = Math.round((matchedCount / coreAssets.length) * 20);
    }

    // Summing Score
    const score = Math.max(0, Math.min(100, savingsScore + insuranceScore + nomineeScore + healthScore + completenessScore));

    // Recommendations Generation
    const recommendations: string[] = [];
    if (savingsScore < 15) {
      recommendations.push(`Increase emergency cash reserve. Currently, your savings of ${formatCurrency(sim.savings, prefCurrency)} will only cover ${(sim.savings / (monthlyExpenses || 1)).toFixed(1)} months of expenses. Target ${formatCurrency(targetSavings, prefCurrency)} (6 months cover).`);
    }
    if (insuranceScore < 15) {
      recommendations.push(`Inadequate Life Insurance. Current cover is ${formatCurrency(lifeInsuranceValue, prefCurrency)}. Target at least 10x annual expenses (${formatCurrency(targetInsurance, prefCurrency)}) to protect dependents.`);
    }
    const missingNominees = eligibleAssets.filter(a => !a.nomineeName);
    if (missingNominees.length > 0) {
      recommendations.push(`Assign nominees for outstanding assets. (${missingNominees.map(n => n.name).join(', ')}) lack designated heirs, which will complicate probate processes.`);
    }
    if (!hasEmergency) {
      recommendations.push('Designate at least one Emergency Contact in settings to ensure digital vault decryption key transfer.');
    }
    if (!hasHealth) {
      recommendations.push('Register a Health Insurance policy to shield your liquid cash from emergency medical hospital bills.');
    }
    if (completenessScore < 15) {
      recommendations.push('Upload physical document copies for all vault records. Scanned copies are required to trigger verified claims.');
    }

    if (recommendations.length === 0) {
      recommendations.push('Excellent! All core digital vaults, savings goals, nominee assignments, and emergency plans are in superb order.');
    }

    return {
      score,
      breakdown: { savingsScore, insuranceScore, nomineeScore, healthScore, completenessScore },
      recommendations
    };
  },

  // Calculate Emergency Readiness Status
  calculateEmergencyReadiness(
    assets: Asset[],
    contacts: Contact[],
    documents: Document[]
  ): EmergencyReadinessReport {
    // 1. Contacts Score (Max 35)
    // Has emergency contact? Yes = 20, Keys granted = 35. None = 0.
    const emergencyContacts = contacts.filter(c => c.isEmergencyContact);
    let contactsScore = 0;
    if (emergencyContacts.length > 0) {
      const keysGranted = emergencyContacts.some(c => c.decryptionKeysGranted);
      contactsScore = keysGranted ? 35 : 20;
    }

    // 2. Insurance Score (Max 30)
    // Has Life Cover = 15, Has Health Cover = 15.
    const hasLife = assets.some(isLifeInsuranceAsset);
    const hasHealth = assets.some(a => a.category === 'insurance' && a.name.toLowerCase().includes('health'));
    const insuranceScore = (hasLife ? 15 : 0) + (hasHealth ? 15 : 0);

    // 3. Documents Score (Max 35)
    // Percentage of core assets with analyzed documents
    const coreAssets = assets.filter(a => ['insurance', 'bank', 'investment', 'property', 'medical'].includes(a.category));
    let documentsScore = 35;
    if (coreAssets.length > 0) {
      const matched = coreAssets.filter(a =>
        documents.some(d => d.category === a.category && d.status === 'analyzed')
      ).length;
      documentsScore = Math.round((matched / coreAssets.length) * 35);
    }

    const score = contactsScore + insuranceScore + documentsScore;
    let level: 'SECURE' | 'GUARDED' | 'VULNERABLE' = 'VULNERABLE';
    if (score >= 80) level = 'SECURE';
    else if (score >= 50) level = 'GUARDED';

    return {
      score,
      level,
      breakdown: { contactsScore, insuranceScore, documentsScore }
    };
  },

  // Calculate Financial Risk Index (0-100, higher is riskier)
  calculateFinancialRisk(
    savings: number,
    expenses: number,
    insurance: number,
    emis: number,
    dependents: number,
    assets: Asset[],
    prefCurrency: string
  ): FinancialRiskReport {
    const monthlyOutflow = expenses + emis;

    // 1. Savings Risk (Max 35 pts)
    const targetSavings = monthlyOutflow * 6;
    let savingsRisk = 0;
    if (monthlyOutflow > 0) {
      savingsRisk = Math.max(0, 35 - (savings / targetSavings) * 35);
    } else {
      savingsRisk = 0;
    }

    // 2. Debt Burden Risk (Max 25 pts)
    const debtRatio = monthlyOutflow > 0 ? (emis / monthlyOutflow) : 0;
    const debtRisk = Math.min(25, Math.round(debtRatio * 50));

    // 3. Dependents & Life Cover Risk (Max 25 pts)
    let lifeRisk = 0;
    if (dependents > 0) {
      const targetInsurance = Math.max(convertCurrency(500000, 'USD', prefCurrency), monthlyOutflow * 12 * 10);
      lifeRisk = Math.max(0, 25 - (insurance / targetInsurance) * 25);
    } else {
      lifeRisk = Math.max(0, 10 - (insurance / convertCurrency(200000, 'USD', prefCurrency)) * 10);
    }

    // 4. Missing Nominees Risk (Max 15 pts)
    const eligibleAssets = assets.filter(a => ['insurance', 'bank', 'investment', 'property'].includes(a.category));
    let nomineeRisk = 0;
    if (eligibleAssets.length > 0) {
      const missingNomineeCount = eligibleAssets.filter(a => !a.nomineeName).length;
      nomineeRisk = Math.round((missingNomineeCount / eligibleAssets.length) * 15);
    }

    const score = Math.max(0, Math.min(100, Math.round(savingsRisk + debtRisk + lifeRisk + nomineeRisk)));

    let level: 'Low' | 'Medium' | 'High' = 'Low';
    if (score >= 70) level = 'High';
    else if (score >= 35) level = 'Medium';

    // Insights generation
    const insights: string[] = [];
    if (savingsRisk > 15) {
      insights.push(`Liquid reserves are critically low. Your savings will only sustain your household for ${(savings / (monthlyOutflow || 1)).toFixed(1)} months of expenses. Standard guidelines recommend a minimum 6-month buffer.`);
    } else {
      insights.push(`Your liquid cash reserves cover ${(savings / (monthlyOutflow || 1)).toFixed(1)} months of emergency expenses, which is inside secure limits.`);
    }

    if (debtRisk > 15) {
      insights.push(`Outstanding debt obligations consume ${(debtRatio * 100).toFixed(0)}% of your monthly outflows. This represents a heavy fixed cost structure that increases cash drawdown vulnerability.`);
    }

    if (dependents > 0 && lifeRisk > 10) {
      insights.push(`Your Term Life Insurance cover (${formatCurrency(insurance, prefCurrency)}) is insufficient for ${dependents} dependents. To insulate your family from loss of income, target a cover of at least 10x annual outflows (${formatCurrency(Math.max(500000, monthlyOutflow * 12 * 10), prefCurrency)}).`);
    } else if (dependents > 0) {
      insights.push(`Your term life insurance cover provides robust coverage for your ${dependents} dependents.`);
    }

    if (nomineeRisk > 5) {
      insights.push(`Warning: Multiple high-value assets lack registered nominee heirs. This leaves your family exposed to complex legal probate claims in emergency scenarios.`);
    }

    return {
      score,
      level,
      insights
    };
  },

  // Calculate Family Readiness Report
  calculateFamilyReadiness(
    assets: Asset[],
    contacts: Contact[],
    documents: Document[]
  ): FamilyReadinessReport {
    const strengths: string[] = [];
    const risks: string[] = [];
    const recommendations: string[] = [];
    
    // 1. Insurance Policies Analysis
    const hasInsurance = assets.some(a => a.category === 'insurance');
    if (hasInsurance) {
      strengths.push('Insurance protection available');
    }

    // 2. Emergency Contacts Analysis
    const hasEmergencyContact = contacts.some(c => c.isEmergencyContact);
    if (hasEmergencyContact) {
      strengths.push('Emergency contact configured');
    } else {
      risks.push('Missing emergency contacts');
      recommendations.push('Add emergency contacts');
    }

    // 3. Medical Records Analysis & Healthcare Status
    const medicalDocs = documents.filter(d => d.category === 'medical' || (d.extractedData && (d.extractedData.diseases?.length || d.extractedData.doctorNames?.length)));
    const hasMedical = assets.some(a => a.category === 'medical') || medicalDocs.length > 0;
    
    let doctorInformationAvailable = false;
    let medicalRecordsAvailable = false;
    
    if (hasMedical) {
      strengths.push('Medical records uploaded');
      medicalRecordsAvailable = true;
    } else {
      risks.push('No medical records uploaded');
      recommendations.push('Upload medical records');
    }

    const medicalProfile = this.buildMedicalProfile(documents);
    if (medicalProfile.doctorNames.length > 0) {
      doctorInformationAvailable = true;
    }

    const emergencyGuidance: string[] = [];
    if (hasMedical && medicalProfile) {
      if (medicalProfile.hospitalNames.length > 0) {
        emergencyGuidance.push(`Contact ${medicalProfile.hospitalNames[0]}`);
      }
      if (medicalProfile.doctorNames.length > 0) {
        emergencyGuidance.push(`Inform ${medicalProfile.doctorNames[0]}`);
      }
      if (medicalProfile.diseases.length > 0) {
        emergencyGuidance.push(`Carry latest ${medicalProfile.diseases.join(', ')} reports`);
      }
      if (medicalProfile.medications.length > 0) {
        emergencyGuidance.push(`Patient is on medication: ${medicalProfile.medications.join(', ')}`);
      }
      if (assets.some(a => a.category === 'insurance' && a.name.toLowerCase().includes('health')) || medicalProfile.healthInsuranceDetails) {
        emergencyGuidance.push('Carry health insurance card');
      }
    } else {
      emergencyGuidance.push('No medical documents found. Upload reports to generate emergency guidance.');
    }

    // 4. Assets & Nominees Analysis
    const eligibleAssets = assets.filter(a => ['insurance', 'bank', 'investment', 'property'].includes(a.category));
    const hasAssets = assets.length > 0;
    const hasNomineesConfigured = eligibleAssets.length > 0 && eligibleAssets.every(a => !!a.nomineeName);
    
    if (!hasNomineesConfigured) {
      risks.push('Missing nominee');
      recommendations.push('Add nominee information');
    }

    // Calculate score (0-100) across 5 areas, 20 points each:
    let score = 0;
    
    // Pillar 1: Insurance Policies (20 pts)
    if (hasInsurance) score += 20;

    // Pillar 2: Emergency Contacts (20 pts)
    if (hasEmergencyContact) score += 20;

    // Pillar 3: Medical Records (20 pts)
    if (hasMedical) score += 20;

    // Pillar 4: Assets & Nominees completeness (20 pts)
    if (hasAssets) {
      if (eligibleAssets.length > 0) {
        const withNomineeCount = eligibleAssets.filter(a => !!a.nomineeName).length;
        score += Math.round((withNomineeCount / eligibleAssets.length) * 20);
      } else {
        score += 20; // Assets exist, none require nominee (e.g. only subscriptions/loans)
      }
    }

    // Pillar 5: Documents (20 pts)
    if (documents.length > 0) {
      score += 20;
    }

    const hasLoans = assets.some(a => a.category === 'loan');
    const hasHealthInsurance = assets.some(a => a.category === 'insurance' && a.name.toLowerCase().includes('health')) || !!medicalProfile.healthInsuranceDetails;

    // Derive breakdown scores for Dashboard widget (mirrors EmergencyReadinessReport logic)
    const emergencyContacts = contacts.filter(c => c.isEmergencyContact);
    let contactsScore = 0;
    if (emergencyContacts.length > 0) {
      const keysGranted = emergencyContacts.some(c => c.decryptionKeysGranted);
      contactsScore = keysGranted ? 35 : 20;
    }
    const hasLife = assets.some(a => a.category === 'insurance' && (
      a.name.toLowerCase().includes('life') ||
      a.name.toLowerCase().includes('term') ||
      a.name.toLowerCase().includes('lic') ||
      a.name.toLowerCase().includes('endowment')
    ));
    const insuranceScore = (hasLife ? 15 : 0) + (hasHealthInsurance ? 15 : 0);
    const documentsScore = documents.length >= 3 ? 35 : documents.length === 2 ? 25 : documents.length === 1 ? 15 : 0;

    return {
      score,
      strengths,
      risks,
      recommendations,
      breakdown: {
        contactsScore,
        insuranceScore,
        documentsScore,
      },
      financialStatus: {
        insuranceAvailable: hasInsurance,
        assetsRegistered: hasAssets,
        loansTracked: hasLoans
      },
      healthcareStatus: {
        medicalRecordsAvailable,
        doctorInformationAvailable,
        healthInsuranceAvailable: hasHealthInsurance,
        medicalProfile
      },
      emergencyGuidance
    };
  },

  // AI Assistant Chatbot Core Logic
  respondToChat(query: string, assets: Asset[], contacts: Contact[], sim: SimulatorInput, docs: Document[], prefCurrency: string): string {
    const q = query.toLowerCase();

    // Helper to look up a relationship for a given nominee name from contacts
    const getRelationshipForNominee = (nomineeName: string, contactsList: Contact[]): string => {
      if (!nomineeName) return 'Not designated';
      const cleanNominee = nomineeName.toLowerCase().trim();
      const match = contactsList.find(c => c.name.toLowerCase().trim() === cleanNominee);
      if (match) return match.relationship;
      const partial = contactsList.find(c => 
        c.name.toLowerCase().includes(cleanNominee) || 
        cleanNominee.includes(c.name.toLowerCase())
      );
      if (partial) return partial.relationship;
      return 'Not designated';
    };

    // Helper to strip all markdown from output
    const cleanOutput = (text: string): string => {
      let cleaned = text.replace(/\*\*/g, '');
      cleaned = cleaned.replace(/\*/g, '');
      cleaned = cleaned.replace(/###/g, '');
      cleaned = cleaned.replace(/##/g, '');
      cleaned = cleaned.replace(/#/g, '');
      return cleaned.trim();
    };

    // 1. Irrelevant keyword check (General fallback rule)
    const relevantKeywords = [
      'asset', 'account', 'bank', 'property', 'investment', 'insurance', 'policy', 'policies',
      'nominee', 'beneficiary', 'heir', 'medical', 'health', 'prescription', 'medication',
      'doctor', 'hospital', 'condition', 'disease', 'loan', 'borrow', 'eligibility', 'liability',
      'debt', 'emi', 'emergency', 'legacy', 'contact', 'checklist', 'readiness', 'score', 'security',
      'hello', 'hi ', 'hey', 'help', 'own', 'savings', 'simulator', 'survival', 'how long'
    ];

    const isRelevant = relevantKeywords.some(keyword => q.includes(keyword)) || q === 'hi' || q === 'hello' || q === 'hey';
    if (!isRelevant) {
      return "I am your LifeVault assistant and can only help with information stored in your LifeVault account, including assets, insurance, nominees, medical records, emergency contacts, loans, and legacy planning.";
    }

    // 2. Greeting check
    if (q === 'hi' || q === 'hello' || q === 'hey' || q.includes('hello') || q.includes('hi ') || q.includes('hey')) {
      return "Hello. I am your LifeVault assistant. I can help with information stored in your LifeVault account, including assets, insurance, nominees, medical records, emergency contacts, loans, and legacy planning.";
    }

    // 3. NOMINEE ASSISTANT
    if (q.includes('nomine') || q.includes('beneficiary') || q.includes('heir')) {
      if (assets.length === 0) {
        return "This information is not available in your LifeVault records.";
      }
      
      const eligible = assets.filter(a => ['insurance', 'bank', 'investment', 'property'].includes(a.category));
      if (eligible.length === 0) {
        return "This information is not available in your LifeVault records.";
      }

      let lines = ["Nominee Summary"];
      eligible.forEach(asset => {
        lines.push("");
        lines.push(`Asset: ${asset.name}`);
        const isBankOrInv = asset.category === 'bank' || asset.category === 'investment';
        const label = isBankOrInv ? "Account Number" : "Policy Number";
        lines.push(`${label}: ${asset.policyNumber || 'Not available'}`);
        
        if (asset.nomineeName) {
          lines.push(`Nominee: ${asset.nomineeName}`);
          const rel = getRelationshipForNominee(asset.nomineeName, contacts);
          lines.push(`Relationship: ${rel}`);
        } else {
          lines.push("Nominee: No nominee assigned.");
          lines.push("");
          lines.push("Recommendation:");
          lines.push("Add a nominee to avoid inheritance complications.");
        }
      });
      return cleanOutput(lines.join("\n"));
    }

    // 4. LOAN ELIGIBILITY ANALYSIS
    if (q.includes('loan') && (q.includes('take') || q.includes('get') || q.includes('eligible') || q.includes('how much') || q.includes('home') || q.includes('can i'))) {
      let currentAssetsVal = 0;
      let outstandingLiabilitiesVal = 0;

      assets.forEach(a => {
        const val = a.valuation_amount !== undefined ? a.valuation_amount : a.value;
        const code = a.currency_code || 'USD';
        const converted = convertCurrency(val, code, prefCurrency);
        
        if (['bank', 'investment', 'property'].includes(a.category)) {
          currentAssetsVal += converted;
        } else if (a.category === 'loan') {
          outstandingLiabilitiesVal += converted;
        }
      });

      if (currentAssetsVal === 0 && outstandingLiabilitiesVal === 0) {
        return "This information is not available in your LifeVault records.";
      }

      const netAssets = currentAssetsVal - outstandingLiabilitiesVal;
      let minElig = 0;
      let maxElig = 0;
      if (netAssets > 0) {
        minElig = Math.max(0, Math.round((netAssets * 0.3) / 50000) * 50000);
        maxElig = Math.max(0, Math.round((netAssets * 0.45) / 50000) * 50000);
      }

      const ratio = currentAssetsVal > 0 ? (outstandingLiabilitiesVal / currentAssetsVal) : 1;
      let riskLevel = 'Low';
      if (ratio > 0.4) {
        riskLevel = 'High';
      } else if (ratio > 0.15) {
        riskLevel = 'Medium';
      }

      const responseText = [
        "Loan Assessment",
        "",
        "Current Assets:",
        formatCurrency(currentAssetsVal, prefCurrency),
        "",
        "Outstanding Liabilities:",
        formatCurrency(outstandingLiabilitiesVal, prefCurrency),
        "",
        "Estimated Loan Eligibility:",
        `${formatCurrency(minElig, prefCurrency)} - ${formatCurrency(maxElig, prefCurrency)}`,
        "",
        "Risk Level:",
        riskLevel,
        "",
        "Note:",
        "This is an estimate and not a lender approval."
      ].join("\n");

      return cleanOutput(responseText);
    }

    // 5. INSURANCE ANALYSIS
    if (q.includes('insurance') && (q.includes('enough') || q.includes('under') || q.includes('coverage') || q.includes('status') || q.includes('limit') || q.includes('cover'))) {
      const insurancePolicies = assets.filter(a => a.category === 'insurance');
      if (insurancePolicies.length === 0) {
        return "This information is not available in your LifeVault records.";
      }

      let totalCoverage = 0;
      insurancePolicies.forEach(a => {
        const val = a.valuation_amount !== undefined ? a.valuation_amount : a.value;
        const code = a.currency_code || 'USD';
        totalCoverage += convertCurrency(val, code, prefCurrency);
      });

      const annualExpenses = (sim.expenses + sim.emis) * 12;
      const targetInsurance = Math.max(convertCurrency(500000, 'USD', prefCurrency), annualExpenses * 10);

      let status = 'Adequate';
      let rec = 'Your insurance coverage is adequate to protect your dependents and cover liabilities.';
      
      if (totalCoverage < targetInsurance) {
        status = 'Underinsured';
        const shortfall = Math.round((targetInsurance - totalCoverage) / 100000) * 100000;
        rec = `Consider increasing coverage by ${formatCurrency(shortfall > 0 ? shortfall : 1000000, prefCurrency)} to fully protect dependents.`;
      }

      const responseText = [
        "Insurance Assessment",
        "",
        `Active Policies: ${insurancePolicies.length}`,
        "",
        "Total Coverage:",
        formatCurrency(totalCoverage, prefCurrency),
        "",
        "Coverage Status:",
        status,
        "",
        "Recommendation:",
        rec
      ].join("\n");

      return cleanOutput(responseText);
    }

    // 6. ASSET ASSISTANT
    if (q.includes('asset') || q.includes('own') || q.includes('account') || q.includes('bank') || q.includes('property') || q.includes('investment')) {
      if (assets.length === 0) {
        return "This information is not available in your LifeVault records.";
      }

      const bankCount = assets.filter(a => a.category === 'bank').length;
      const investmentCount = assets.filter(a => a.category === 'investment').length;
      const propertyCount = assets.filter(a => a.category === 'property').length;
      const insuranceCount = assets.filter(a => a.category === 'insurance').length;

      let totalVal = 0;
      assets.forEach(a => {
        const val = a.valuation_amount !== undefined ? a.valuation_amount : a.value;
        const code = a.currency_code || 'USD';
        totalVal += convertCurrency(val, code, prefCurrency);
      });

      const responseText = [
        "Asset Overview",
        "",
        `Bank Accounts: ${bankCount}`,
        `Investments: ${investmentCount}`,
        `Properties: ${propertyCount}`,
        `Insurance Policies: ${insuranceCount}`,
        "",
        "Total Estimated Value:",
        formatCurrency(totalVal, prefCurrency)
      ].join("\n");

      return cleanOutput(responseText);
    }

    // 7. MEDICAL RECORD ASSISTANT
    if (q.includes('medical') || q.includes('health') || q.includes('condition') || q.includes('prescription') || q.includes('medication') || q.includes('doctor') || q.includes('hospital') || q.includes('disease')) {
      const profile = this.buildMedicalProfile(docs);
      const medicalDocs = docs.filter(d => d.category === 'medical');
      
      const hasHealth = assets.some(a => a.category === 'insurance' && a.name.toLowerCase().includes('health')) || 
                        !!profile.healthInsuranceDetails;

      const hasConditions = profile.diseases.length > 0;
      const hasDoctors = profile.doctorNames.length > 0;
      const hasHospitals = profile.hospitalNames.length > 0;
      const hasMeds = profile.medications.length > 0;

      if (medicalDocs.length === 0 && !hasConditions && !hasDoctors && !hasHospitals && !hasMeds) {
        return "No medical records are currently stored.";
      }

      let lines = ["Medical Summary", ""];
      
      lines.push("Conditions:");
      if (hasConditions) {
        profile.diseases.forEach(d => lines.push(`- ${d}`));
      } else {
        lines.push("- None");
      }
      lines.push("");

      lines.push("Doctors:");
      if (hasDoctors) {
        profile.doctorNames.forEach(d => lines.push(`- ${d}`));
      } else {
        lines.push("- None");
      }
      lines.push("");

      lines.push("Hospitals:");
      if (hasHospitals) {
        profile.hospitalNames.forEach(h => lines.push(`- ${h}`));
      } else {
        lines.push("- None");
      }
      lines.push("");

      lines.push("Medications:");
      if (hasMeds) {
        profile.medications.forEach(m => lines.push(`- ${m}`));
      } else {
        lines.push("- None");
      }
      lines.push("");

      lines.push("Health Insurance:");
      lines.push(hasHealth ? "Active" : "Inactive");

      return cleanOutput(lines.join("\n"));
    }

    // 8. EMERGENCY ASSISTANT
    if (q.includes('emergency') || q.includes('family know') || q.includes('legacy') || q.includes('action plan') || q.includes('checklist')) {
      const bankCount = assets.filter(a => a.category === 'bank').length;
      const investmentCount = assets.filter(a => a.category === 'investment').length;
      const propertyCount = assets.filter(a => a.category === 'property').length;
      const insuranceCount = assets.filter(a => a.category === 'insurance').length;
      
      let totalVal = 0;
      assets.forEach(a => {
        const val = a.valuation_amount !== undefined ? a.valuation_amount : a.value;
        const code = a.currency_code || 'USD';
        totalVal += convertCurrency(val, code, prefCurrency);
      });
      
      const assetSumText = [
        `Bank Accounts: ${bankCount}`,
        `Investments: ${investmentCount}`,
        `Properties: ${propertyCount}`,
        `Insurance Policies: ${insuranceCount}`,
        `Total Estimated Value: ${formatCurrency(totalVal, prefCurrency)}`
      ].join("\n");

      const eligible = assets.filter(a => ['insurance', 'bank', 'investment', 'property'].includes(a.category));
      let nomineeSumText = '';
      if (eligible.length === 0) {
        nomineeSumText = "No financial or property assets registered.";
      } else {
        const nomineeLines: string[] = [];
        eligible.forEach(a => {
          if (a.nomineeName) {
            const rel = getRelationshipForNominee(a.nomineeName, contacts);
            nomineeLines.push(`${a.name}: Nominee: ${a.nomineeName} (${rel})`);
          } else {
            nomineeLines.push(`${a.name}: Nominee: No nominee assigned`);
          }
        });
        nomineeSumText = nomineeLines.join("\n");
      }

      const insurancePolicies = assets.filter(a => a.category === 'insurance');
      let insCoverage = 0;
      insurancePolicies.forEach(a => {
        const val = a.valuation_amount !== undefined ? a.valuation_amount : a.value;
        const code = a.currency_code || 'USD';
        insCoverage += convertCurrency(val, code, prefCurrency);
      });
      const annualExpenses = (sim.expenses + sim.emis) * 12;
      const targetInsurance = Math.max(convertCurrency(500000, 'USD', prefCurrency), annualExpenses * 10);
      const insStatus = insCoverage >= targetInsurance ? 'Adequate' : 'Underinsured';
      const insSumText = [
        `Active Policies: ${insurancePolicies.length}`,
        `Total Coverage: ${formatCurrency(insCoverage, prefCurrency)}`,
        `Status: ${insStatus}`
      ].join("\n");

      const eContacts = contacts.filter(c => c.isEmergencyContact);
      let contactSumText = '';
      if (eContacts.length === 0) {
        contactSumText = "No emergency contacts registered.";
      } else {
        contactSumText = eContacts.map(c => 
          `Name: ${c.name} (${c.relationship}) / Phone: ${c.phone} / Email: ${c.email} / Access: ${c.decryptionKeysGranted ? 'Granted' : 'Pending'}`
        ).join("\n");
      }

      const missingItems: string[] = [];
      const priorityActions: string[] = [];

      const missingNomineesList = eligible.filter(a => !a.nomineeName);
      if (missingNomineesList.length > 0) {
        missingItems.push(`Missing nominees for: ${missingNomineesList.map(a => a.name).join(', ')}`);
        priorityActions.push("Assign nominees to outstanding bank accounts, investments, and insurance policies.");
      }
      if (eContacts.length === 0) {
        missingItems.push("Missing emergency contacts");
        priorityActions.push("Add at least one emergency contact in settings.");
      }
      if (insurancePolicies.length === 0) {
        missingItems.push("Missing insurance policies");
        priorityActions.push("Upload and register life or health insurance policies.");
      }
      const medicalDocs = docs.filter(d => d.category === 'medical');
      if (medicalDocs.length === 0) {
        missingItems.push("Missing medical records");
        priorityActions.push("Upload and scan health records or medical profiles.");
      }

      if (missingItems.length === 0) {
        missingItems.push("None. Your LifeVault is fully completed!");
      }
      if (priorityActions.length === 0) {
        priorityActions.push("Monitor vault updates and review security recommendations periodically.");
      }

      const emergencyResp = [
        "Emergency Summary",
        "",
        "Assets:",
        assetSumText,
        "",
        "Nominees:",
        nomineeSumText,
        "",
        "Insurance:",
        insSumText,
        "",
        "Emergency Contacts:",
        contactSumText,
        "",
        "Missing Information:",
        missingItems.map(item => `- ${item}`).join("\n"),
        "",
        "Priority Actions:",
        priorityActions.map(act => `- ${act}`).join("\n")
      ].join("\n");

      return cleanOutput(emergencyResp);
    }

    // 9. MISSING DATA DETECTION
    if (q.includes('missing') || q.includes('incomplete') || q.includes('recommendation') || q.includes('alert') || q.includes('notification')) {
      const eligible = assets.filter(a => ['insurance', 'bank', 'investment', 'property'].includes(a.category));
      const missingNomineesList = eligible.filter(a => !a.nomineeName);
      const eContacts = contacts.filter(c => c.isEmergencyContact);
      const insurancePolicies = assets.filter(a => a.category === 'insurance');
      const medicalDocs = docs.filter(d => d.category === 'medical');

      let lines = ["Missing Information Assessment", ""];
      let recs: string[] = [];

      if (missingNomineesList.length > 0) {
        lines.push("Missing Nominees:");
        missingNomineesList.forEach(a => {
          lines.push(`- ${a.name} (No nominee assigned)`);
          recs.push(`Add a nominee for ${a.name} to avoid inheritance complications.`);
        });
        lines.push("");
      }

      if (eContacts.length === 0) {
        lines.push("Missing Emergency Contacts:");
        lines.push("- No emergency contact designated");
        recs.push("Designate at least one emergency contact in settings.");
        lines.push("");
      }

      if (insurancePolicies.length === 0) {
        lines.push("Missing Insurance:");
        lines.push("- No active insurance policies registered");
        recs.push("Upload or manually add your life and health insurance policies.");
        lines.push("");
      }

      if (medicalDocs.length === 0) {
        lines.push("Missing Medical Records:");
        lines.push("- No medical records or profiles stored");
        recs.push("Upload your health reports to create a secure medical summary.");
        lines.push("");
      }

      if (recs.length === 0) {
        return "All nominee assignments, emergency contacts, insurance policies, and medical records are fully registered. No missing information detected.";
      }

      lines.push("Recommendations:");
      recs.forEach(r => lines.push(`- ${r}`));

      return cleanOutput(lines.join("\n"));
    }

    // 10. FAMILY READINESS ANALYSIS
    if (q.includes('score') || q.includes('security') || q.includes('readiness') || q.includes('report') || q.includes('how ready')) {
      const report = this.calculateFamilyReadiness(assets, contacts, docs);

      let lines = [
        "Family Readiness Score",
        "",
        `Score: ${report.score}/100`,
        "",
        "Strengths:"
      ];

      if (report.strengths.length > 0) {
        report.strengths.forEach(s => lines.push(`- ${s}`));
      } else {
        lines.push("- None");
      }
      lines.push("");

      lines.push("Risks:");
      if (report.risks.length > 0) {
        report.risks.forEach(r => lines.push(`- ${r}`));
      } else {
        lines.push("- None");
      }
      lines.push("");

      lines.push("Recommendations:");
      if (report.recommendations.length > 0) {
        report.recommendations.forEach(rec => lines.push(`- ${rec}`));
      } else {
        lines.push("- None");
      }

      return cleanOutput(lines.join("\n"));
    }

    // 11. Simulator / Savings Survival Analysis
    if (q.includes('simulator') || q.includes('survival') || q.includes('how long') || q.includes('last') || q.includes('savings')) {
      const monthly = sim.expenses + sim.emis;
      const duration = monthly > 0 ? (sim.savings / monthly) : 100;

      const responseText = [
        "Financial Survival Analysis",
        "",
        "Current Cash Savings:",
        formatCurrency(sim.savings, prefCurrency),
        "",
        "Monthly Outflows:",
        formatCurrency(monthly, prefCurrency),
        "",
        "Estimated Emergency Survival Duration:",
        `${duration.toFixed(1)} months`,
        "",
        "Recommendation:",
        duration < 6 
          ? "Increase emergency cash reserve to cover at least 6 months of expenses." 
          : "Your emergency cash reserve is sufficient. Consider investing surplus in higher yield assets."
      ].join("\n");

      return cleanOutput(responseText);
    }

    // Default Fallback
    return "I am your LifeVault assistant and can only help with information stored in your LifeVault account, including assets, insurance, nominees, medical records, emergency contacts, loans, and legacy planning.";
  }
};
