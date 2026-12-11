import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { LANGS, useI18n } from "../i18n/index.jsx";
import { ErrorNote } from "../components/ui.jsx";

export default function Profile() {
  const { t, lang, setLang } = useI18n();
  const { patient, update } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: patient.name, email: patient.email || "", gender: patient.gender || "", date_of_birth: patient.date_of_birth || "", language: patient.language,
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setSaved(false); };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const p = await update({ name: form.name, email: form.email.trim() || null, gender: form.gender || null,
        date_of_birth: form.date_of_birth || null, language: form.language });
      if (p.language !== lang) setLang(p.language);
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const locale = { en: "en-IN", hi: "hi-IN", pa: "pa-IN" }[lang];
  return (
    <div className="auth">
      <form className="form" onSubmit={save}>
        <h1>{t("profile.title")}</h1>
        <p className="lead">{t("profile.memberSince", { d: new Date(patient.created_at + "Z").toLocaleDateString(locale, { dateStyle: "long" }) })}</p>
        <label className="field">
          <span>{t("auth.phone")}</span>
          <input value={patient.phone} readOnly aria-describedby="phone-locked" />
          <small id="phone-locked">{t("profile.phoneLocked")}</small>
        </label>
        <label className="field">
          <span>{t("auth.name")}</span>
          <input value={form.name} onChange={set("name")} required minLength={2} maxLength={100} />
        </label>
        <label className="field">
          <span>{t("auth.email")}</span>
          <input type="email" value={form.email} onChange={set("email")} autoComplete="email"
                 placeholder="name@gmail.com" maxLength={254} aria-describedby="email-hint" />
          <small id="email-hint">{t("auth.emailHint")}</small>
        </label>
        <div className="field-row">
          <label className="field">
            <span>{t("auth.gender")}</span>
            <select value={form.gender} onChange={set("gender")}>
              <option value="">{t("auth.choose")}</option>
              {["female", "male", "other", "prefer_not"].map((g) => <option key={g} value={g}>{t(`auth.genders.${g}`)}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t("auth.dob")}</span>
            <input type="date" value={form.date_of_birth} onChange={set("date_of_birth")} max={new Date().toISOString().slice(0, 10)} />
          </label>
        </div>
        <fieldset className="field">
          <legend>{t("auth.language")}</legend>
          <div className="seg">
            {LANGS.map((l) => (
              <label key={l.code} className={`seg-opt${form.language === l.code ? " active" : ""}`}>
                <input type="radio" name="language" value={l.code} checked={form.language === l.code} onChange={set("language")} />
                {l.label}
              </label>
            ))}
          </div>
        </fieldset>
        <ErrorNote error={error} />
        {saved && <p className="note note-ok" role="status">{t("common.saved")}</p>}
        <button className="btn btn-big btn-block" disabled={busy}>{t("common.save")}</button>
        <p className="form-foot">
          <button type="button" className="link-btn" onClick={() => navigate("/app", { state: { guide: true } })}>
            {t("profile.replay")}
          </button>
        </p>
      </form>
    </div>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="empty">
      <h1>{t("errors.notFound")}</h1>
      <Link to="/" className="btn">{t("errors.goHome")}</Link>
    </div>
  );
}
