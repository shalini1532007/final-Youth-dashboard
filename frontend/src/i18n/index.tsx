import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { EN, type TranslationDict } from './en';
import { KN } from './kn';
import { HI } from './hi';

export type LanguageCode = 'en' | 'kn' | 'hi';

const DICTS: Record<LanguageCode, TranslationDict> = {
  en: EN,
  kn: KN,
  hi: HI,
};

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
];

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  t: EN,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    const saved = window.localStorage.getItem('ylc_lang');
    if (saved === 'en' || saved === 'kn' || saved === 'hi') return saved;
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    window.localStorage.setItem('ylc_lang', lang);
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang: setLangState, t: DICTS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
