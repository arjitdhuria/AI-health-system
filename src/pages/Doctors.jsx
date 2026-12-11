import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { LANGS, useI18n } from "../i18n/index.jsx";
import DoctorCard from "../components/DoctorCard.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";

export default function Doctors() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState(null);

  const department = params.get("department") || "";
  const day = params.get("day") ?? "";
  const language = params.get("language") || "";
  const q = params.get("q") || "";
  const todayIdx = (new Date().getDay() + 6) % 7;
  const dayIdx = day === "" ? null : Number(day);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === "" || value == null) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  useEffect(() => { api("/departments").then(setDepartments).catch(setError); }, []);

  const load = useCallback(() => {
    setError(null);
    setDoctors(null);
    api("/doctors", { params: { department, day, language, q } }).then(setDoctors).catch(setError);
  }, [department, day, language, q]);

  useEffect(() => {
    const id = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(id);
  }, [load, q]);

  const short = t("days.short");
  const long = t("days.long");
  const filtered = department || day !== "" || language || q;

  return (
    <div>
      <header className="page-head">
        <h1>{t("doctors.title")}</h1>
        <p className="lead">{t("doctors.lead")}</p>
      </header>

      <section className="filters" aria-label="Filters">
        <label className="field">
          <span>{t("doctors.department")}</span>
          <select value={department} onChange={(e) => setFilter("department", e.target.value)}>
            <option value="">{t("doctors.allDepartments")}</option>
            {departments.map((d) => (
              <option key={d.code} value={d.code}>{t(`departments.${d.code}`)} ({d.doctor_count})</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t("doctors.language")}</span>
          <select value={language} onChange={(e) => setFilter("language", e.target.value)}>
            <option value="">{t("doctors.anyLanguage")}</option>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
        <label className="field field-grow">
          <span>{t("doctors.search")}</span>
          <input type="search" value={q} onChange={(e) => setFilter("q", e.target.value)} placeholder="Dr. …" />
        </label>
        <fieldset className="field field-days">
          <legend>{t("doctors.day")}</legend>
          <div className="day-picker">
            <button type="button" className={day === "" ? "active" : ""} aria-pressed={day === ""}
                    onClick={() => setFilter("day", "")}>{t("doctors.anyDay")}</button>
            {short.map((d, i) => (
              <button key={i} type="button" title={long[i]} aria-label={long[i]} aria-pressed={dayIdx === i}
                      className={`${dayIdx === i ? "active" : ""}${i === todayIdx ? " is-today" : ""}`}
                      onClick={() => setFilter("day", String(i))}>
                {d}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <div className="results-bar">
        <p aria-live="polite">
          {doctors && (doctors.length === 1 ? t("doctors.countOne") : t("doctors.count", { n: doctors.length }))}
          {dayIdx !== null && doctors && <> · {long[dayIdx]}{dayIdx === todayIdx ? ` (${t("doctors.today")})` : ""}</>}
        </p>
        {filtered && <button type="button" className="link-btn" onClick={() => setParams({}, { replace: true })}>{t("doctors.clear")}</button>}
      </div>

      <ErrorNote error={error} onRetry={load} />
      {!doctors && !error ? <Loading /> : doctors && doctors.length === 0 ? (
        <div className="empty">
          <p>{t("doctors.noResults")}</p>
          <button type="button" className="btn btn-quiet" onClick={() => setParams({}, { replace: true })}>{t("doctors.clear")}</button>
        </div>
      ) : (
        <div className="doctor-list">
          {doctors?.map((d) => <DoctorCard key={d.id} doctor={d} day={dayIdx} />)}
        </div>
      )}
    </div>
  );
}
