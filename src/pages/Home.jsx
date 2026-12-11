import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useI18n } from "../i18n/index.jsx";
import LanguageSwitch from "../components/LanguageSwitch.jsx";

export default function Home() {
  const { t } = useI18n();
  const { patient } = useAuth();
  if (patient) return <Navigate to="/app" replace />;

  const features = [1, 2, 3, 4];
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-glyphs" aria-hidden="true">
          <span>A</span><span>अ</span><span>ਅ</span>
        </div>
        <div className="hero-copy">
          <h1>{t("home.title")}</h1>
          <p className="lead">{t("home.lead")}</p>
          <div className="hero-lang">
            <LanguageSwitch large />
          </div>
          <div className="hero-cta">
            <Link to="/signup" className="btn btn-big">{t("home.start")}</Link>
            <Link to="/signin" className="link">{t("home.haveAccount")}</Link>
          </div>
        </div>
      </section>
      <section className="features" aria-label="Features">
        {features.map((n) => (
          <div key={n} className="feature">
            <h2>{t(`home.f${n}t`)}</h2>
            <p>{t(`home.f${n}d`)}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
