import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useI18n } from "../i18n/index.jsx";
import DoctorCard from "../components/DoctorCard.jsx";
import Onboarding from "../components/Onboarding.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";

const ACTIONS = [
  { to: "/app/assistant", key: "aAssistant", icon: "M4 5h16v11H9l-5 4z M8 10h8 M8 13h5" },
  { to: "/app/doctors", key: "aDoctor", icon: "M5 4h14v16H5z M9 9h6 M12 6v6 M8 16h8" },
  { to: "/app/nearby", key: "aNearby", icon: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" },
  { to: "/app/history", key: "aHistory", icon: "M12 7v5l3 2 M3.5 12a8.5 8.5 0 1 0 2.5-6 M3 4v4h4" },
  { to: "/app/symptoms", key: "aHealth", icon: "M4 12h4l2-5 4 10 2-5h4" },
  { to: "/app/profile", key: "aProfile", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 4-6 8-6s8 2 8 6" },
];

export default function Dashboard() {
  const { t } = useI18n();
  const { patient } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);
  const [today, setToday] = useState(null);
  const [error, setError] = useState(null);
  const [showGuide, setShowGuide] = useState(!patient.onboarding_completed || Boolean(location.state?.guide));

  const load = useCallback(() => {
    setError(null);
    api("/me/account-status").then(setStatus).catch(setError);
    api("/doctors", { params: { day: "today" } }).then(setToday).catch(setError);
  }, []);

  useEffect(load, [load, patient.onboarding_completed, patient.gender, patient.date_of_birth]);

  const closeGuide = () => {
    setShowGuide(false);
    if (location.state?.guide) navigate(".", { replace: true, state: {} });
  };

  const dayIdx = (new Date().getDay() + 6) % 7;
  const firstName = patient.name.split(" ")[0];

  return (
    <div className="dashboard">
      {showGuide && <Onboarding onDone={closeGuide} />}
      <header className="page-head">
        <h1>{t("dashboard.hello", { name: firstName })}</h1>
        <p className="lead">{t("dashboard.today", { day: t("days.long")[dayIdx] })}</p>
      </header>

      <ErrorNote error={error} onRetry={load} />

      <section className="assist-cta" aria-labelledby="cta-h">
        <div>
          <h2 id="cta-h">{t("dashboard.ctaTitle")}</h2>
          <p>{t("dashboard.ctaLead")}</p>
        </div>
        <div className="row" style={{ marginTop: 0 }}>
          <Link to="/app/assistant" className="btn btn-big">{t("dashboard.ctaStart")}</Link>
          <Link to="/app/emergency" className="btn btn-alarm btn-big">{t("dashboard.ctaSos")}</Link>
        </div>
      </section>

      <div className="dash-grid">
        <section className="panel account" aria-labelledby="acct-h">
          <div className="panel-head">
            <h2 id="acct-h">{t("dashboard.accountTitle")}</h2>
            {status && <span className="muted">{t("dashboard.accountDone", { n: status.completed, t: status.total })}</span>}
          </div>
          {!status ? <Loading /> : (
            <>
              <div className="meter" aria-hidden="true">
                <span style={{ width: `${(status.completed / status.total) * 100}%` }} />
              </div>
              <ul className="checklist">
                {status.items.map((i) => (
                  <li key={i.key} className={i.done ? "done" : ""}>
                    <span className="tick" aria-hidden="true">{i.done ? "✓" : ""}</span>
                    {t(`dashboard.items.${i.key}`)}
                  </li>
                ))}
              </ul>
              {status.completed < status.total && (
                <Link to="/app/profile" className="link">{t("dashboard.completeProfile")}</Link>
              )}
            </>
          )}
        </section>

        <section className="panel actions" aria-labelledby="act-h">
          <h2 id="act-h">{t("dashboard.actionsTitle")}</h2>
          <ul className="action-list">
            {ACTIONS.map((a) => (
              <li key={a.key}>
                <Link to={a.to} className="action">
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                    <path d={a.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>
                    <strong>{t(`dashboard.${a.key}`)}</strong>
                    <small>{t(`dashboard.${a.key}D`)}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="today-section" aria-labelledby="today-h">
        <div className="panel-head">
          <h2 id="today-h">{t("dashboard.todayTitle")}</h2>
          <Link to="/app/doctors" className="link">{t("dashboard.seeAll")}</Link>
        </div>
        {!today ? <Loading /> : today.length === 0 ? <p className="muted">{t("dashboard.noneToday")}</p> : (
          <div className="doctor-list">
            {today.slice(0, 6).map((d) => <DoctorCard key={d.id} doctor={d} day={dayIdx} compact />)}
          </div>
        )}
      </section>
    </div>
  );
}
