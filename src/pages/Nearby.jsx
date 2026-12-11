import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useI18n } from "../i18n/index.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";
import { MapFrame, PlaceList, useGeo } from "../components/care.jsx";

const DEPTS = ["GENMED", "CARDIO", "NEURO", "DERM", "GASTRO", "PULMO", "ENDO", "ORTHO", "INFECT", "ENT", "URO", "SURG",
               "PAED", "GYN"];

/** Nearby doctors / clinics for a department, using the device location (Google Maps or OpenStreetMap). */
export default function Nearby() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const department = (params.get("department") || "GENMED").toUpperCase();
  const geo = useGeo(true);
  const [result, setResult] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (geo.status !== "ok") return;
    setResult(null);
    setError(null);
    api("/places/doctors", { params: { lat: geo.coords.lat, lng: geo.coords.lng, department } })
      .then((r) => { setResult(r); setChosen(r.places?.[0] || null); })
      .catch(setError);
  }, [geo.status, geo.coords?.lat, geo.coords?.lng, department]);

  const searchUrl = geo.coords
    ? `https://www.google.com/maps/search/${encodeURIComponent(t(`nearby.q.${department}`))}/@${geo.coords.lat},${geo.coords.lng},14z`
    : `https://www.google.com/maps/search/${encodeURIComponent(t(`nearby.q.${department}`))}`;

  return (
    <div>
      <header className="page-head">
        <h1>{t("nearby.title")}</h1>
        <p className="lead">{t("nearby.lead")}</p>
      </header>
      <section className="filters nearby-filters" aria-label="Filters">
        <label className="field">
          <span>{t("doctors.department")}</span>
          <select value={department} onChange={(e) => setParams({ department: e.target.value }, { replace: true })}>
            {DEPTS.map((d) => <option key={d} value={d}>{t(`departments.${d}`)}</option>)}
          </select>
        </label>
        <div className="field">
          <span>{t("nearby.inApp")}</span>
          <Link className="btn btn-quiet" to={`/app/doctors?department=${department}`}>
            {t("health.findDoctors", { dept: t(`departments.${department}`) })}
          </Link>
        </div>
      </section>

      {geo.status !== "ok" && (
        <div className={`note${geo.status === "denied" || geo.status === "unsupported" ? " note-error" : ""}`}>
          <span>{geo.status === "asking" || geo.status === "idle" ? t("emergency.locating") : t("emergency.denied")}</span>
          {(geo.status === "denied" || geo.status === "unsupported") && (
            <span className="row" style={{ margin: 0 }}>
              <button type="button" className="link-btn" onClick={geo.request}>{t("common.retry")}</button>
              <a className="link" href={searchUrl} target="_blank" rel="noreferrer">{t("nearby.openGoogle")}</a>
            </span>
          )}
        </div>
      )}
      <ErrorNote error={error} />
      {geo.status === "ok" && !result && !error && <Loading />}
      {result && (
        result.places.length === 0 ? (
          <div className="empty">
            <p>{t("nearby.none")}</p>
            <a className="btn btn-quiet" href={searchUrl} target="_blank" rel="noreferrer">{t("nearby.openGoogle")}</a>
          </div>
        ) : (
          <div className="nearby-grid">
            <div>
              <MapFrame lat={chosen?.lat} lng={chosen?.lng} label={chosen?.name} />
              <a className="link small" href={searchUrl} target="_blank" rel="noreferrer">{t("nearby.openGoogle")}</a>
            </div>
            <div>
              <PlaceList places={result.places} selected={chosen} onSelect={setChosen} t={t} />
              <p className="muted small">{t("nearby.source", { s: result.source })} · {t("nearby.verify")}</p>
            </div>
          </div>
        )
      )}
    </div>
  );
}
