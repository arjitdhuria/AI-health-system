import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/index.jsx";
import DoctorCard from "./DoctorCard.jsx";

/** Browser geolocation with clear states: idle | asking | ok | denied | unsupported. */
export function useGeo(auto = false) {
  const [state, setState] = useState({ status: "idle", coords: null, error: null });
  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setState({ status: "unsupported", coords: null, error: null });
      return;
    }
    setState((s) => ({ ...s, status: "asking" }));
    navigator.geolocation.getCurrentPosition(
      (pos) => setState({ status: "ok", coords: { lat: pos.coords.latitude, lng: pos.coords.longitude,
                                                     accuracy: pos.coords.accuracy }, error: null }),
      (err) => setState({ status: "denied", coords: null, error: err.message }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }, []);
  useEffect(() => { if (auto) request(); }, [auto, request]);
  return { ...state, request };
}

/** Google Maps embed (no API key needed) centred on a point. */
export function MapFrame({ lat, lng, label, zoom = 15 }) {
  if (lat == null || lng == null) return null;
  const q = encodeURIComponent(`${lat},${lng}${label ? ` (${label})` : ""}`);
  return (
    <div className="map-frame">
      <iframe title={label || "Map"} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${q}&z=${zoom}&output=embed`} />
    </div>
  );
}

export function UrgencyScale({ level }) {
  return (
    <span className="urgency-scale" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n === level ? "on" : ""}>{n}</span>)}
    </span>
  );
}

export function Sources({ sources }) {
  const { t } = useI18n();
  if (!sources?.length) return null;
  return (
    <details className="sources">
      <summary>{t("assistant.sources", { n: sources.length })}</summary>
      <ul>{sources.map((s) => <li key={s.id}><strong>{s.title}</strong> <span className="muted">· {s.source}</span></li>)}</ul>
    </details>
  );
}

export function DiseaseInfo({ info }) {
  const { t } = useI18n();
  if (!info) return null;
  return (
    <div className="disease-info">
      <h4>{t("assistant.about", { name: info.name })}</h4>
      {info.description && <p>{info.description}</p>}
      <dl>
        <dt>{t("assistant.causes")}</dt><dd>{info.causes}</dd>
        <dt>{t("assistant.treatment")}</dt><dd>{info.treatment}</dd>
        <dt>{t("assistant.medicines")}</dt>
        <dd><ul>{info.medicines.map((m) => <li key={m}>{m}</li>)}</ul>
          <small className="muted">{t("assistant.medNote")}</small></dd>
        {info.precautions?.length > 0 && (<>
          <dt>{t("assistant.precautions")}</dt>
          <dd><ul>{info.precautions.map((p) => <li key={p}>{p}</li>)}</ul></dd>
        </>)}
        <dt>{t("assistant.seeDoctor")}</dt><dd>{info.see_doctor}</dd>
      </dl>
    </div>
  );
}

export function TriageCard({ reply }) {
  const { t } = useI18n();
  const tri = reply.triage;
  const level = tri.esi_level;
  const dept = tri.department_code;
  return (
    <section className={`panel result triage urg-${level}`} aria-label={t("assistant.assessment")}>
      {tri.emergency && (
        <div className="alarm" role="alert">
          <strong>{t("health.emergencyTitle")}</strong>
          <p>{t("health.emergencyBody")}</p>
          <div className="row">
            <a className="btn btn-alarm" href="tel:108">{t("emergency.call108")}</a>
            <a className="btn btn-alarm" href="tel:112">{t("health.call")}</a>
            <Link className="btn btn-quiet" to={`/app/emergency${reply.emergency_event_id ? `?event=${reply.emergency_event_id}` : ""}`}>
              {t("assistant.openEmergency")}
            </Link>
          </div>
        </div>
      )}
      <dl className="result-key">
        <div>
          <dt>{t("health.visit")}</dt>
          <dd>{t(`departments.${dept}`)}</dd>
        </div>
        <div>
          <dt>{t("assistant.esi")}</dt>
          <dd><UrgencyScale level={level} />{t(`health.urgencyLevels.${level}`)}</dd>
        </div>
      </dl>
      {tri.first_aid && (
        <div className="first-aid"><strong>{t("emergency.firstAid")}: {tri.first_aid.title}</strong><p>{tri.first_aid.text}</p></div>
      )}
      {reply.triage.answer && <p className="llm-answer">{reply.triage.answer}</p>}
      {tri.conditions?.length > 0 && (
        <>
          <h3>{t("health.likely")}</h3>
          <ol className="likely">
            {tri.conditions.map((p) => (
              <li key={p.disease}>
                <div className="likely-row"><strong>{p.disease}</strong><span>{Math.round(p.probability * 100)}%</span></div>
                <div className="bar" aria-hidden="true"><span style={{ width: `${Math.max(2, p.probability * 100)}%` }} /></div>
              </li>
            ))}
          </ol>
        </>
      )}
      {tri.precautions?.length > 0 && (
        <>
          <h3>{t("assistant.precautions")}</h3>
          <ul className="ticks">{tri.precautions.map((p) => <li key={p}>{p}</li>)}</ul>
        </>
      )}
      <details className="why">
        <summary>{t("assistant.why")}</summary>
        <ul>{tri.rationale.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="muted small">{t("assistant.trace", { model: tri.model_version || "–", llm: tri.llm_model, src: tri.trigger_source })}</p>
      </details>
      {tri.disease_info && <details className="about"><summary>{t("assistant.about", { name: tri.disease_info.name })}</summary><DiseaseInfo info={tri.disease_info} /></details>}
      {reply.doctors?.length > 0 && (
        <>
          <h3>{t("assistant.recommendedDoctors")}</h3>
          <div className="doctor-list">{reply.doctors.map((d) => <DoctorCard key={d.id} doctor={d} compact />)}</div>
        </>
      )}
      <div className="row">
        <Link className="btn" to={`/app/nearby?department=${dept}`}>{t("assistant.nearby", { dept: t(`departments.${dept}`) })}</Link>
        <Link className="btn btn-quiet" to={`/app/doctors?department=${dept}`}>{t("health.findDoctors", { dept: t(`departments.${dept}`) })}</Link>
      </div>
      <Sources sources={reply.sources} />
      <p className="disclaimer">{t("health.disclaimer")}</p>
    </section>
  );
}

const STATUS_CLASS = { low: "warn", high: "warn", critical_low: "crit", critical_high: "crit", positive: "crit",
                       normal: "ok", negative: "ok" };

export function ReportCard({ report }) {
  const { t } = useI18n();
  return (
    <section className="panel report-card" aria-label={t("assistant.reportTitle")}>
      <div className="panel-head">
        <h3>{t("assistant.reportTitle")}{report.filename ? `: ${report.filename}` : ""}</h3>
        <span className="muted small">{t("assistant.readBy", { m: report.method })}</span>
      </div>
      {report.warnings?.map((w) => <p key={w} className="note">{w}</p>)}
      {report.summary && <p className="llm-answer">{report.summary}</p>}
      {report.findings?.length > 0 && (
        <table className="findings">
          <thead><tr><th>{t("assistant.test")}</th><th>{t("assistant.value")}</th><th>{t("assistant.typical")}</th><th>{t("assistant.status")}</th></tr></thead>
          <tbody>
            {report.findings.map((f) => (
              <tr key={f.key}>
                <td>{f.test}<small className="muted">{f.status !== "normal" && f.status !== "negative" ? ` – ${f.meaning}` : ""}</small></td>
                <td>{f.value} {f.unit}</td>
                <td>{f.reference}</td>
                <td><span className={`pill pill-${STATUS_CLASS[f.status] || "ok"}`}>{t(`assistant.st.${f.status}`)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted small">{t("assistant.piiMasked", { n: report.pii_masked })}</p>
      {report.masked_text && (
        <details className="transcript">
          <summary>{t("assistant.transcript")}</summary>
          <pre>{report.masked_text}</pre>
        </details>
      )}
    </section>
  );
}

export function InfoCard({ reply }) {
  const { t } = useI18n();
  return (
    <section className="panel info-card">
      {reply.info && <DiseaseInfo info={reply.info} />}
      <Sources sources={reply.sources} />
      <p className="disclaimer">{t("health.disclaimer")}</p>
    </section>
  );
}

export function PlaceList({ places, selected, onSelect, t }) {
  return (
    <ul className="places">
      {places.map((p) => (
        <li key={p.id} className={selected?.id === p.id ? "picked" : ""}>
          <button type="button" className="place-main" onClick={() => onSelect?.(p)}>
            <strong>{p.name}</strong>
            <span className="muted small">{p.address}</span>
          </button>
          <div className="place-meta">
            <span className="dist">{t("nearby.km", { n: p.distance_km })}</span>
            {p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="link">{t("nearby.call")}</a>}
            <a href={p.directions} target="_blank" rel="noreferrer" className="link">{t("nearby.directions")}</a>
          </div>
        </li>
      ))}
    </ul>
  );
}
