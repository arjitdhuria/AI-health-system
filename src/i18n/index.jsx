import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import en from "./en.js";
import hi from "./hi.js";
import pa from "./pa.js";
import extra from "./modules23.js";

export const LANGS = [
  { code: "en", glyph: "A", label: "English" },
  { code: "hi", glyph: "अ", label: "हिन्दी" },
  { code: "pa", glyph: "ਅ", label: "ਪੰਜਾਬੀ" },
];

function merge(base, add) {
  const out = { ...base };
  Object.entries(add).forEach(([k, v]) => {
    out[k] = v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object"
      ? merge(base[k], v) : v;
  });
  return out;
}
const DICTS = { en: merge(en, extra.en), hi: merge(hi, extra.hi), pa: merge(pa, extra.pa) };
const KEY = "aihealth.lang";

function lookup(dict, key) {
  return key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), dict);
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && DICTS[saved]) return saved;
    } catch { /* storage unavailable */ }
    return "en";
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  }, [lang]);

  const setLang = useCallback((code) => DICTS[code] && setLangState(code), []);

  const t = useCallback((key, vars) => {
    let value = lookup(DICTS[lang], key);
    if (value === undefined) value = lookup(DICTS.en, key);
    if (value === undefined) return key;
    if (typeof value === "string" && vars) {
      value = value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
    }
    return value;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
