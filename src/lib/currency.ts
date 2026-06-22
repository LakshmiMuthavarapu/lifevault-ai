export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

export const CURRENCIES: Currency[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' }
];

export const getCurrencySymbol = (code?: string): string => {
  if (!code) return '$';
  const currency = CURRENCIES.find(c => c.code.toUpperCase() === code.toUpperCase());
  return currency ? currency.symbol : '$';
};

export const getDefaultCurrency = (): string => {
  try {
    const locale = (navigator.language || 'en-US').toUpperCase();
    const lang = locale.split('-')[0].toLowerCase();
    
    if (locale.includes('IN') || lang === 'hi' || lang === 'ta' || lang === 'te' || lang === 'kn' || lang === 'ml' || lang === 'mr' || lang === 'gu' || lang === 'bn') return 'INR';
    if (locale.includes('GB')) return 'GBP';
    if (locale.includes('AE') || (lang === 'ar' && locale.includes('AE'))) return 'AED';
    if (locale.includes('CA')) return 'CAD';
    if (locale.includes('AU')) return 'AUD';
    if (locale.includes('SG')) return 'SGD';
    if (locale.includes('JP') || lang === 'ja') return 'JPY';
    
    const euroCountries = ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'FI', 'IE', 'PT', 'GR', 'LU', 'SK', 'SI', 'EE', 'LV', 'LT', 'CY', 'MT'];
    if (euroCountries.some(c => locale.includes(c)) || ['de', 'fr', 'it', 'es', 'nl', 'el', 'pt'].includes(lang)) {
      return 'EUR';
    }
  } catch {
    // Ignore error and fall back
  }
  return 'USD';
};

export const CURRENCY_LOCALES: Record<string, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'ar-AE',
  CAD: 'en-CA',
  AUD: 'en-AU',
  SGD: 'en-SG',
  JPY: 'ja-JP'
};

export const EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  INR: 83.5,
  EUR: 0.93,
  GBP: 0.79,
  AED: 3.67,
  CAD: 1.37,
  AUD: 1.51,
  SGD: 1.35,
  JPY: 157.0
};

export const convertCurrency = (amount: number, from: string, to: string): number => {
  const fromRate = EXCHANGE_RATES[from.toUpperCase()] || 1;
  const toRate = EXCHANGE_RATES[to.toUpperCase()] || 1;
  return (amount / fromRate) * toRate;
};

export const formatCurrency = (amount: number, code?: string): string => {
  const currencyCode = (code || 'USD').toUpperCase();
  const symbol = getCurrencySymbol(currencyCode);
  const sign = amount < 0 ? '-' : '';
  
  const locale = CURRENCY_LOCALES[currencyCode] || 'en-US';
  const formattedVal = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.abs(amount));
  
  if (symbol === 'د.إ') {
    return `${sign}${symbol} ${formattedVal}`;
  }
  return `${sign}${symbol}${formattedVal}`;
};

export const formatShortValue = (val: number, currCode: string): string => {
  const currencyCode = currCode.toUpperCase();
  const symbol = getCurrencySymbol(currencyCode);
  const sign = val < 0 ? '-' : '';
  const absVal = Math.abs(val);

  if (currencyCode === 'INR') {
    if (absVal >= 10000000) {
      const formatted = (absVal / 10000000).toFixed(1).replace(/\.0$/, '');
      return `${sign}${symbol}${formatted} Cr`;
    }
    if (absVal >= 100000) {
      const formatted = (absVal / 100000).toFixed(1).replace(/\.0$/, '');
      return `${sign}${symbol}${formatted} L`;
    }
    return formatCurrency(val, currencyCode);
  }

  // For USD, EUR, etc.
  if (absVal >= 1000000) {
    const formatted = (absVal / 1000000).toFixed(1).replace(/\.0$/, '');
    return `${sign}${symbol}${formatted}M`;
  }
  if (absVal >= 1000) {
    const formatted = (absVal / 1000).toFixed(1).replace(/\.0$/, '');
    return `${sign}${symbol}${formatted}k`;
  }
  return formatCurrency(val, currencyCode);
};


