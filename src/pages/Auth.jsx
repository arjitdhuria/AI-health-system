import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { LANGS, useI18n } from "../i18n/index.jsx";
import { ErrorNote, OtpInput, useCountdown } from "../components/ui.jsx";

// How codes are delivered (demo | sms | email), from /api/status, so sign-up knows whether email is required.
function useOtpDelivery() {
  const [delivery, setDelivery] = useState(null);
  useEffect(() => {
    let alive = true;
    api("/status", { auth: false }).then((s) => alive && setDelivery(s.otp_delivery || "demo")).catch(() => {});
    return () => { alive = false; };
  }, []);
  return delivery;
}

function formatPhone(p) {
  return p.startsWith("+91") ? `+91 ${p.slice(3, 8)} ${p.slice(8)}` : p;
}

function OtpStep({ sent, purpose, onChangeNumber }) {
  const { t } = useI18n();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [info, setInfo] = useState(sent);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [left, setLeft] = useCountdown(sent.resend_after);

  const verify = async (e) => {
    e?.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api("/auth/verify-otp", { method: "POST", auth: false,
        body: { phone: info.phone, purpose, code } });
      login(res);
      navigate(location.state?.from || "/app", { replace: true });
    } catch (err) {
      setError(err);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      const res = await api("/auth/send-otp", { method: "POST", auth: false, body: { phone: info.phone, purpose } });
      setInfo(res);
      setCode("");
      setLeft(res.resend_after);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <form className="form" onSubmit={verify} noValidate>
      <h1>{t("auth.otpTitle")}</h1>
      <p className="lead">{info.delivery === "email"
        ? t("auth.otpSentToEmail", { email: info.sent_to })
        : t("auth.otpSentTo", { phone: info.sent_to || formatPhone(info.phone) })}</p>
      {info.demo_otp && (
        <button type="button" className="demo-otp" onClick={() => setCode(info.demo_otp)}>
          <span>{t("auth.demoOtp")}</span>
          <strong>{info.demo_otp}</strong>
        </button>
      )}
      <OtpInput value={code} onChange={setCode} disabled={busy} autoFocus />
      <p className="hint">{t("auth.codeHelp", { m: Math.round(info.expires_in / 60) })}</p>
      <ErrorNote error={error} />
      <button className="btn btn-big btn-block" disabled={busy || code.length !== 6}>{t("auth.verify")}</button>
      <div className="form-foot">
        {left > 0
          ? <span className="muted">{t("auth.resendIn", { s: left })}</span>
          : <button type="button" className="link-btn" onClick={resend}>{t("auth.resend")}</button>}
        <button type="button" className="link-btn" onClick={onChangeNumber}>{t("auth.changeNumber")}</button>
      </div>
    </form>
  );
}

export function Signup() {
  const { t, lang } = useI18n();
  const { patient } = useAuth();
  const [form, setForm] = useState({ name: "", phone: "", email: "", gender: "", date_of_birth: "", language: lang });
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const delivery = useOtpDelivery();
  if (patient) return <Navigate to="/app" replace />;
  const emailRequired = delivery === "email";

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = { name: form.name, phone: form.phone, language: form.language, email: form.email.trim() || null,
        gender: form.gender || null, date_of_birth: form.date_of_birth || null };
      setSent(await api("/auth/signup", { method: "POST", auth: false, body }));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      {sent ? (
        <OtpStep sent={sent} purpose="signup" onChangeNumber={() => setSent(null)} />
      ) : (
        <form className="form" onSubmit={submit}>
          <h1>{t("auth.signupTitle")}</h1>
          <p className="lead">{t("auth.signupLead")}</p>
          <label className="field">
            <span>{t("auth.name")}</span>
            <input value={form.name} onChange={set("name")} required minLength={2} maxLength={100} autoComplete="name" />
          </label>
          <label className="field">
            <span>{t("auth.phone")}</span>
            <div className="phone-input">
              <span aria-hidden="true">+91</span>
              <input value={form.phone} onChange={set("phone")} required inputMode="tel" autoComplete="tel-national"
                     placeholder="98765 43210" aria-describedby="phone-hint" />
            </div>
            <small id="phone-hint">{t("auth.phoneHint")}</small>
          </label>
          <label className="field">
            <span>{t("auth.email")}{!emailRequired && <> <em>({t("common.optional")})</em></>}</span>
            <input type="email" value={form.email} onChange={set("email")} required={emailRequired}
                   autoComplete="email" placeholder="name@gmail.com" maxLength={254} aria-describedby="email-hint" />
            <small id="email-hint">{t(emailRequired ? "auth.emailHintRequired" : "auth.emailHint")}</small>
          </label>
          <div className="field-row">
            <label className="field">
              <span>{t("auth.gender")} <em>({t("common.optional")})</em></span>
              <select value={form.gender} onChange={set("gender")}>
                <option value="">{t("auth.choose")}</option>
                {["female", "male", "other", "prefer_not"].map((g) => (
                  <option key={g} value={g}>{t(`auth.genders.${g}`)}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t("auth.dob")} <em>({t("common.optional")})</em></span>
              <input type="date" value={form.date_of_birth} onChange={set("date_of_birth")}
                     max={new Date().toISOString().slice(0, 10)} />
            </label>
          </div>
          <fieldset className="field">
            <legend>{t("auth.language")}</legend>
            <div className="seg">
              {LANGS.map((l) => (
                <label key={l.code} className={`seg-opt${form.language === l.code ? " active" : ""}`}>
                  <input type="radio" name="language" value={l.code} checked={form.language === l.code}
                         onChange={set("language")} />
                  {l.label}
                </label>
              ))}
            </div>
          </fieldset>
          <ErrorNote error={error} />
          <button className="btn btn-big btn-block" disabled={busy}>{t("auth.sendOtp")}</button>
          <p className="form-foot"><Link to="/signin" className="link">{t("auth.haveAccount")}</Link></p>
        </form>
      )}
    </div>
  );
}

export function Signin() {
  const { t } = useI18n();
  const { patient, sessionEnded } = useAuth();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (patient) return <Navigate to="/app" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setSent(await api("/auth/send-otp", { method: "POST", auth: false, body: { phone, purpose: "login" } }));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      {sent ? (
        <OtpStep sent={sent} purpose="login" onChangeNumber={() => setSent(null)} />
      ) : (
        <form className="form" onSubmit={submit}>
          <h1>{t("auth.signinTitle")}</h1>
          <p className="lead">{t("auth.signinLead")}</p>
          {sessionEnded && <div className="note">{t("errors.session")}</div>}
          <label className="field">
            <span>{t("auth.phone")}</span>
            <div className="phone-input">
              <span aria-hidden="true">+91</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel"
                     autoComplete="tel-national" placeholder="98765 43210" autoFocus />
            </div>
          </label>
          <ErrorNote error={error} />
          <button className="btn btn-big btn-block" disabled={busy}>{t("auth.sendOtp")}</button>
          <p className="form-foot"><Link to="/signup" className="link">{t("auth.noAccount")}</Link></p>
        </form>
      )}
    </div>
  );
}
