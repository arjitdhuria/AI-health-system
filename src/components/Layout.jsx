import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useI18n } from "../i18n/index.jsx";
import LanguageSwitch from "./LanguageSwitch.jsx";

export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--neem)" />
        <path d="M16 8v16M8 16h16" stroke="var(--paper)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="24" cy="8" r="3.2" fill="var(--haldi)" />
      </svg>
      <span className="brand-name">AI-Health</span>
    </span>
  );
}

export default function Layout() {
  const { patient, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to={patient ? "/app" : "/"} className="brand-link" aria-label="AI-Health home"><Brand /></Link>
          {patient && (
            <nav className="mainnav" aria-label={t("nav.menu")}>
              <NavLink to="/app" end>{t("nav.dashboard")}</NavLink>
              <NavLink to="/app/assistant">{t("nav.assistant")}</NavLink>
              <NavLink to="/app/doctors">{t("nav.doctors")}</NavLink>
              <NavLink to="/app/nearby">{t("nav.nearby")}</NavLink>
              <NavLink to="/app/history">{t("nav.history")}</NavLink>
              <NavLink to="/app/profile">{t("nav.profile")}</NavLink>
            </nav>
          )}
          <div className="topbar-end">
            {patient && <Link to="/app/emergency" className="btn btn-alarm sos-btn" aria-label={t("nav.sosLabel")}>SOS</Link>}
            <LanguageSwitch />
            {patient ? (
              <button type="button" className="btn btn-quiet" onClick={signOut}>{t("common.signOut")}</button>
            ) : (
              <Link to="/signin" className="btn btn-quiet">{t("common.signIn")}</Link>
            )}
          </div>
        </div>
      </header>
      <main className="page" id="main">
        <Outlet />
      </main>
      <footer className="footer">
        <p>{t("common.emergency")}</p>
      </footer>
    </div>
  );
}
