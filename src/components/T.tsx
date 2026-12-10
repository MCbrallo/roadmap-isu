'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import { translateText } from '@/lib/translationService';

// Client-side localStorage cache for translations
function getCached(text: string, lang: string): string | null {
  try {
    const key = `t:${lang}:${text.slice(0, 120)}`;
    return localStorage.getItem(key);
  } catch { return null; }
}

function setCache(text: string, lang: string, translated: string) {
  try {
    const key = `t:${lang}:${text.slice(0, 120)}`;
    localStorage.setItem(key, translated);
  } catch { /* quota exceeded — ignore */ }
}

/**
 * <T> component: wraps English text and auto-translates it based on locale.
 * Shows original text immediately, replaces with translation when ready.
 *
 * Usage:
 *   <T>Some English text</T>
 *   <T text="Some English text" />
 */
export default function T({ children, text }: { children?: React.ReactNode; text?: string }) {
  const { locale } = useLanguage();
  const source = text || (typeof children === 'string' ? children : null);
  const [translated, setTranslated] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!source || locale === 'en') {
      setTranslated(null);
      return;
    }

    // Check client cache first
    const cached = getCached(source, locale);
    if (cached) {
      setTranslated(cached);
      return;
    }

    // Call server action
    let cancelled = false;
    translateText(source, locale).then(result => {
      if (!cancelled && mountedRef.current && result !== source) {
        setTranslated(result);
        setCache(source, locale, result);
      }
    });
    return () => { cancelled = true; };
  }, [source, locale]);

  if (!source) return <>{children}</>;
  if (locale === 'en') return <>{children || source}</>;
  return <>{translated || source}</>;
}

/**
 * Hook version: useT(text) returns translated string
 */
export function useT(text: string): string {
  const { locale } = useLanguage();
  const [translated, setTranslated] = useState(text);

  useEffect(() => {
    if (locale === 'en' || !text) {
      setTranslated(text);
      return;
    }

    const cached = getCached(text, locale);
    if (cached) {
      setTranslated(cached);
      return;
    }

    let cancelled = false;
    translateText(text, locale).then(result => {
      if (!cancelled) {
        setTranslated(result);
        if (result !== text) setCache(text, locale, result);
      }
    });
    return () => { cancelled = true; };
  }, [text, locale]);

  return translated;
}
