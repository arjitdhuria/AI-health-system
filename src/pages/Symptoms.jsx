import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useI18n } from "../i18n/index.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";

export default function Symptoms() {
  const { t } = useI18n();
  const [all, setAll] = useState(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { api("/ml/symptoms").then(setAll).catch(setError); }, []);

  const labels = useMemo(() => Object.fromEntries((all || []).map((s) => [s.id, s.label])), [all]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!all || !q) return [];
    return all.filter((s) => !picked.includes(s.id) && s.label.toLowerCase().includes(q)).slice(0, 8);
  }, [all, query, picked]);

  const add = (id) => { setPicked([...picked, id]); setQuery(""); setResult(null); };
  const remove = (id) => { setPicked(picked.filter((p) => p !== id)); setResult(null); };

  const check = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await api("/ml/predict", { method: "POST", body: { symptoms: picked } }));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="symptoms">
      <header className="page-head">
        <h1>{t("health.title")}</h1>
        <p className="lead">{t("health.lead")}</p>
      </header>

      <div className="sym-grid">
        <section className="panel" aria-labelledby="pick-h">
          <label className="field">
            <span id="pick-h">{t("health.selected")}</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                   placeholder={t("health.search")} disabled={!all}
                   onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) { e.preventDefault(); add(matches[0].id); } }} />
          </label>
          {!all && !error && <Loading />}
          {matches.length > 0 && (
            <ul className="suggest" aria-label="Matching symptoms">
              {matches.map((s) => (
                <li key={s.id}><button type="button" onClick={() => add(s.id)}>+ {s.label}</button></li>
              ))}
            </ul>
          )}
          {query.trim() && all && matches.length === 0 && <p className="muted">{t("health.noMatch", { q: query.trim() })}</p>}

          {picked.length === 0 ? <p className="muted">{t("health.none")}</p> : (
            <ul className="chips">
              {picked.map((id) => (
                <li key={id}>
                  <button type="button" className="chip" onClick={() => remove(id)} aria-label={`Remove ${labels[id]}`}>
                    {labels[id]} <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="row">
            <button type="button" className="btn" onClick={check} disabled={busy || picked.length === 0}>{t("health.check")}</button>
            {picked.length > 0 && <button type="button" className="link-btn" onClick={() => { setPicked([]); setResult(null); }}>{t("health.clear")}</button>}
          </div>
          <ErrorNote error={error} />
        </section>

        {result && <Result result={result} />}
      </div>
    </div>
  );
}

function Result({ result }) {
  const { t } = useI18n();
  const level = result.urgency_level;
  return (
    <section className={`panel result urg-${level}`} aria-live="polite" aria-labelledby="res-h">
      <h2 id="res-h">{t("health.result")}</h2>
      {level <= 2 && (
        <div className="alarm" role="alert">
          <strong>{t("health.emergencyTitle")}</strong>
          <p>{t("health.emergencyBody")}</p>
          <a className="btn btn-alarm" href="tel:112">{t("health.call")}</a>
        </div>
      )}
      <dl className="result-key">
        <div>
          <dt>{t("health.visit")}</dt>
          <dd>{t(`departments.${result.recommended_department_code}`)}</dd>
        </div>
        <div>
          <dt>{t("health.urgency")}</dt>
          <dd>
            <span className="urgency-scale" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n === level ? "on" : ""}>{n}</span>)}
            </span>
            {t(`health.urgencyLevels.${level}`)}
          </dd>
        </div>
      </dl>
      <h3>{t("health.likely")}</h3>
      <ol className="likely">
        {result.predictions.map((p) => (
          <li key={p.disease}>
            <div className="likely-row">
              <strong>{p.disease}</strong>
              <span>{Math.round(p.probability * 100)}%</span>
            </div>
            <div className="bar" aria-hidden="true"><span style={{ width: `${Math.max(2, p.probability * 100)}%` }} /></div>
            <small>{t(`departments.${p.department_code}`)}</small>
          </li>
        ))}
      </ol>
      <Link className="btn btn-quiet" to={`/app/doctors?department=${result.recommended_department_code}`}>
        {t("health.findDoctors", { dept: t(`departments.${result.recommended_department_code}`) })}
      </Link>
      <p className="disclaimer">{t("health.disclaimer")}</p>
    </section>
  );
}
