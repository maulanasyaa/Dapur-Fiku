import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export type CurrencyCode = 'IDR' | 'USD' | 'MYR' | 'SGD' | 'JPY';

export interface AppPreferences {
  currency: CurrencyCode;
  dateFormat: string;
  /** Tampilkan kartu peringatan stok di halaman Bahan Baku & Stok. */
  lowStockAlerts: boolean;
}

interface AppPreferencesContextType extends AppPreferences {
  setCurrency: (c: CurrencyCode) => void;
  setDateFormat: (f: string) => void;
  setLowStockAlerts: (enabled: boolean) => void;
  /** Kembalikan semua preferensi ke nilai default. */
  resetPreferences: () => void;
  /** Format nominal sesuai mata uang aktif (IDR default). */
  formatCurrency: (value: number) => string;
  /** Format tanggal sesuai preferensi aktif. */
  formatDate: (date: Date | string) => string;
}

const AppPreferencesContext = createContext<AppPreferencesContextType | undefined>(
  undefined
);

const DEFAULT_PREFERENCES: AppPreferences = {
  currency: 'IDR',
  dateFormat: 'dd MMM yyyy',
  lowStockAlerts: true,
};

const STORAGE_KEY = 'dapur-fiku-preferences';

const CURRENCY_LOCALE: Record<CurrencyCode, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
  MYR: 'ms-MY',
  SGD: 'en-SG',
  JPY: 'ja-JP',
};

/**
 * Mata uang aktif tingkat modul — dibaca fungsi format murni (formatRupiah dll)
 * sehingga pemakaiannya otomatis mengikuti preferensi tanpa prop-drilling.
 * Di-sinkron oleh AppPreferencesProvider.
 */
let activeCurrency: CurrencyCode = 'IDR';

export function getActiveCurrency(): CurrencyCode {
  return activeCurrency;
}

export function setActiveCurrency(currency: CurrencyCode) {
  activeCurrency = currency;
}

/** Format tanggal aktif tingkat modul (default 'dd MMM yyyy'). */
let activeDateFormat = 'dd MMM yyyy';

export function getActiveDateFormat(): string {
  return activeDateFormat;
}

export function setActiveDateFormat(dateFormat: string) {
  activeDateFormat = dateFormat;
}

function loadPreferences(): AppPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      currency: parsed.currency ?? DEFAULT_PREFERENCES.currency,
      dateFormat: parsed.dateFormat ?? DEFAULT_PREFERENCES.dateFormat,
      lowStockAlerts:
        parsed.lowStockAlerts ?? DEFAULT_PREFERENCES.lowStockAlerts,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AppPreferences>(loadPreferences);

  // Sinkronkan mata uang & format tanggal aktif tingkat modul agar format murni mengikutinya.
  useEffect(() => {
    setActiveCurrency(prefs.currency);
    setActiveDateFormat(prefs.dateFormat);
  }, [prefs.currency, prefs.dateFormat]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const setCurrency = (currency: CurrencyCode) =>
    setPrefs((p) => ({ ...p, currency }));

  const setDateFormat = (dateFormat: string) =>
    setPrefs((p) => ({ ...p, dateFormat }));

  const setLowStockAlerts = (lowStockAlerts: boolean) =>
    setPrefs((p) => ({ ...p, lowStockAlerts }));

  const resetPreferences = () => setPrefs(DEFAULT_PREFERENCES);

  const formatCurrency = (value: number) => {
    const locale = CURRENCY_LOCALE[prefs.currency];
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: prefs.currency,
      maximumFractionDigits: prefs.currency === 'JPY' ? 0 : 2,
    }).format(value);
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return format(d, prefs.dateFormat, { locale: id });
  };

  return (
    <AppPreferencesContext.Provider
      value={{
        ...prefs,
        setCurrency,
        setDateFormat,
        setLowStockAlerts,
        resetPreferences,
        formatCurrency,
        formatDate,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx)
    throw new Error('useAppPreferences must be used within AppPreferencesProvider');
  return ctx;
}
