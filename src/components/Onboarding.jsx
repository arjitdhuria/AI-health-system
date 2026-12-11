import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useI18n } from "../i18n/index.jsx";
import LanguageSwitch from "./LanguageSwitch.jsx";

const STEPS = [
  { key: "s1", art: "welcome" },
  { key: "s2", art: "doctor" },
  { key: "s3", art: "symptom" },
  { key: "s4", art: "language" },
];

function Art({ kind }) {
  if (kind === "doctor") {
    return (
      <div className="ob-art ob-week" aria-hidden="true">
        {[1, 0, 1, 0, 1, 1, 0].map((on, i) => <span key={i} className={on ? "on" : ""} />)}
      </div>
    );
  }
  if (kind === "symptom") {
    return (
      <div className="ob-art ob-chips" aria-hidden="true">
        <span>Fever</span><span>Headache</span><span className="ghost">+</span>
      </div>
    );
  }
  if (kind === "language") {
    return <div className="ob-art"><LanguageSwitch large /></div>;
  }
  return (
    <div className="ob-art ob-glyphs" aria-hidden="true">
      <span>A</span><span>अ</span><span>ਅ</span>
    </div>
  );
}

/** One-time guide, shown after the first sign-in; completion is saved on the server. */
export default function Onboarding({ onDone }) {
  const { t } = useI18n();
  const { setPatient } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async () => {
    setSaving(true);
    try {
      const p = await api("/me/onboarding", { method: "POST", body: { completed: true } });
      setPatient(p);
    } catch { /* still close; it will show again next time */ }
    setSaving(false);
    onDone?.();
  };

  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="ob-title" tabIndex={-1} ref={dialogRef}>
        <p className="ob-step">{t("onboarding.stepOf", { n: step + 1, t: STEPS.length })}</p>
        <div className="ob-progress" aria-hidden="true">
          {STEPS.map((_, i) => <span key={i} className={i <= step ? "done" : ""} />)}
        </div>
        <Art kind={s.art} />
        <h2 id="ob-title">{t(`onboarding.${s.key}t`)}</h2>
        <p>{t(`onboarding.${s.key}d`)}</p>
        <div className="dialog-actions">
          {!last && <button type="button" className="link-btn" onClick={finish} disabled={saving}>{t("onboarding.skip")}</button>}
          <span className="spacer" />
          {step > 0 && <button type="button" className="btn btn-quiet" onClick={() => setStep(step - 1)}>{t("common.back")}</button>}
          {last ? (
            <button type="button" className="btn" onClick={finish} disabled={saving}>{t("onboarding.finish")}</button>
          ) : (
            <button type="button" className="btn" onClick={() => setStep(step + 1)}>{t("onboarding.next")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
