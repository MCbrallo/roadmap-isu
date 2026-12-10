'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { type Locale, t as translate } from '@/lib/translations';

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  locale: 'en',
  setLocale: () => {},
  t: (key: string) => key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Always start with 'en' to match server render — prevents hydration mismatch
  const [locale, setLocaleState] = useState<Locale>('en');

  // Restore saved locale AFTER hydration
  useEffect(() => {
    const saved = localStorage.getItem('app-locale');
    if (saved && ['en', 'es', 'fr', 'pt'].includes(saved)) {
      setLocaleState(saved as Locale);
    }
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem('app-locale', newLocale);
  }, []);

  const t = useCallback((key: string) => translate(locale, key), [locale]);

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
