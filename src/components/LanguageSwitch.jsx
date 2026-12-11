import { LANGS, useI18n } from "../i18n/index.jsx";
import { useAuth } from "../auth.jsx";

/** The A / अ / ਅ switch. Saves the choice to the patient's profile when signed in. */
export default function LanguageSwitch({ large = false }) {
  const { lang, setLang, t } = useI18n();
  const { patient, update } = useAuth();

  const choose = (code) => {
    if (code === lang) return;
    setLang(code);
    if (patient) update({ language: code }).catch(() => {});
  };

  return (
    <div className={`lang${large ? " lang-large" : ""}`} role="radiogroup" aria-label={t("lang.label")}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          role="radio"
          aria-checked={lang === l.code}
          className={`lang-opt lang-${l.code}${lang === l.code ? " active" : ""}`}
          onClick={() => choose(l.code)}
          title={l.label}
        >
          <span className="lang-glyph" aria-hidden="true">{l.glyph}</span>
          {large ? <span className="lang-name">{l.label}</span> : <span className="sr-only">{l.label}</span>}
        </button>
      ))}
    </div>
  );
}
