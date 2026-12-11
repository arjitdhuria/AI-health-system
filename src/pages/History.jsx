import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useI18n } from "../i18n/index.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";
import { UrgencyScale } from "../components/care.jsx";

/** Module 02: patient history of assessments, plus emergency events. */
export default function History() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(() => {
    setError(null);
    api("/history").then(setRows).catch(setError);
    api("/emergency/history").then(setEvents).catch(() => {});
  }, []);
  useEffect(load, [load]);

  const remove = async (cid) => {
    try {
      await api(`/assistant/conversations/${cid}`, { method: "DELETE" });
      setConfirm(null);
      load();
    } catch (e) { setError(e); }
  };

  const fmt = (d) => new Date(d.endsWith("Z") ? d : `${d}Z`).toLocaleString(lang === "en" ? "en-IN" : `${lang}-IN`,
                                                                            { dateStyle: "medium", timeStyle: "short" });
  return (
    <div>
      <header className="page-head">
        <h1>{t("history.title")}</h1>
        <p className="lead">{t("history.lead")}</p>
      </header>
      <ErrorNote error={error} onRetry={load} />
      {!rows ? <Loading /> : rows.length === 0 ? (
        <div className="empty">
          <p>{t("history.none")}</p>
          <Link className="btn" to="/app/assistant">{t("dashboard.aAssistant")}</Link>
        </div>
      ) : (
        <ul className="history">
          {rows.map((h) => (
            <li key={h.id} className={`hist urg-${h.triage_level}`}>
              <div className="hist-main">
                <p className="muted small">{fmt(h.created_at)}</p>
                <h3>{h.chief_complaint || h.symptoms.map((s) => s.replace(/_/g, " ")).join(", ") || "—"}</h3>
                <p>
                  <strong>{t(`departments.${h.department_code}`)}</strong>
                  {h.top_condition && <> · {h.top_condition}</>}
                  {h.trigger_source === "rule_engine" && <> · <span className="pill pill-crit">{t("history.redFlag")}</span></>}
                </p>
              </div>
              <div className="hist-side">
                <UrgencyScale level={h.triage_level} />
                <span className="small">{t(`health.urgencyLevels.${h.triage_level}`)}</span>
                {h.conversation_id && (
                  <span className="row" style={{ marginTop: ".5rem" }}>
                    <Link className="link" to={`/app/assistant?c=${h.conversation_id}`}>{t("history.open")}</Link>
                    {confirm === h.conversation_id ? (
                      <>
                        <button type="button" className="link-btn danger" onClick={() => remove(h.conversation_id)}>{t("history.confirmDelete")}</button>
                        <button type="button" className="link-btn" onClick={() => setConfirm(null)}>{t("history.keep")}</button>
                      </>
                    ) : (
                      <button type="button" className="link-btn" onClick={() => setConfirm(h.conversation_id)}>{t("history.delete")}</button>
                    )}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {events.length > 0 && (
        <section className="panel" aria-labelledby="ev-h" style={{ marginTop: "1.5rem" }}>
          <h2 id="ev-h">{t("history.emergencies")}</h2>
          <ul className="ev-list">
            {events.map((e) => (
              <li key={e.id}>
                <span className="muted small">{fmt(e.created_at)}</span>
                <span>{e.reason}</span>
                <span className={`pill ${e.status === "active" ? "pill-crit" : "pill-ok"}`}>{t(`history.ev.${e.status}`)}</span>
                {e.status === "active" && <Link className="link" to={`/app/emergency?event=${e.id}`}>{t("history.open")}</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
