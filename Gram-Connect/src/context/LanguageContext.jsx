import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations.js';

const LanguageContext = createContext(null);

// The language lives in a cookie (not localStorage) so the server can read it
// and render the correct language on the very first paint.
export function LanguageProvider({ initialLang, children }) {
  const [lang, setLang] = useState(initialLang === 'kn' ? 'kn' : 'en');

  useEffect(() => {
    document.documentElement.lang = lang;
    document.cookie = `gc_lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      let s = translations[lang][key] ?? translations.en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
      return s;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, t, toggleLanguage: () => setLang((l) => (l === 'en' ? 'kn' : 'en')) }),
    [lang, t]
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
