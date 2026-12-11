import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useI18n } from "../i18n/index.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";
import { MapFrame, PlaceList, useGeo } from "../components/care.jsx";

/** Module 03: emergency status screen with location, nearby hospitals, SOS and ambulance tracking. */
export default function Emergency() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [eventId, setEventId] = useState(params.get("event"));
  const [event, setEvent] = useState(null);
  const [hospitals, setHospitals] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [firstAid, setFirstAid] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const geo = useGeo(true);

  useEffect(() => { api("/emergency/first-aid", { auth: false }).then(setFirstAid).catch(() => {}); }, []);

  // Resume an event passed in the URL or the patient's active one.
  useEffect(() => {
    const load = eventId ? api(`/emergency/events/${eventId}`) : api("/emergency/active");
    load.then((ev) => { if (ev) { setEvent(ev); setEventId(ev.id); } }).catch(() => {});
  }, [eventId]);

  useEffect(() => {
    if (geo.status !== "ok") return;
    setHospitals(null);
    api("/emergency/hospitals", { params: { lat: geo.coords.lat, lng: geo.coords.lng } })
      .then((res) => { setHospitals(res); if (res.places?.length) setChosen(res.places[0]); })
      .catch((e) => { setHospitals({ source: "unavailable", places: [] }); setError(e); });
  }, [geo.status, geo.coords?.lat, geo.coords?.lng]);

  const sos = async () => {
    setBusy(true);
    setError(null);
    try {
      const body = { event_id: eventId || undefined, request_ambulance: true };
      if (geo.coords) { body.lat = geo.coords.lat; body.lng = geo.coords.lng; }
      if (chosen) body.hospital = { name: chosen.name, lat: chosen.lat, lng: chosen.lng, phone: chosen.phone || null };
      const ev = await api("/emergency/sos", { method: "POST", body });
      setEvent(ev);
      setEventId(ev.id);
      setParams({ event: ev.id }, { replace: true });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const close = async (status) => {
    if (eventId) {
      try { await api(`/emergency/${eventId}/resolve`, { method: "POST", body: { status } }); } catch { /* ignore */ }
    }
    navigate("/app");
  };

  const amb = event?.ambulance;
  const matchedAid = event?.reason ? firstAid.find((f) => event.reason.toLowerCase().includes(f.title.split(" ")[0].toLowerCase())) : null;

  return (
    <div className="emergency">
      <section className="sos-hero" role="alert">
        <h1>{t("emergency.title")}</h1>
        <p>{event?.reason ? t("emergency.reason", { r: event.reason }) : t("emergency.lead")}</p>
        <div className="sos-calls">
          <a className="btn btn-alarm btn-big" href="tel:108">{t("emergency.call108")}</a>
          <a className="btn btn-alarm btn-big" href="tel:112">{t("health.call")}</a>
        </div>
        <p className="small">{t("emergency.callFirst")}</p>
      </section>

      <ErrorNote error={error} />

      <div className="em-grid">
        <section className="panel" aria-labelledby="loc-h">
          <h2 id="loc-h">{t("emergency.nearestTitle")}</h2>
          <LocationState geo={geo} />
          {geo.status === "ok" && !hospitals && <Loading />}
          {hospitals && hospitals.places.length === 0 && (
            <div className="note">
              <span>{t("nearby.none")}</span>
              <a className="link" target="_blank" rel="noreferrer"
                 href={`https://www.google.com/maps/search/hospital/@${geo.coords?.lat},${geo.coords?.lng},14z`}>{t("nearby.openGoogle")}</a>
            </div>
          )}
          {hospitals?.places?.length > 0 && (
            <>
              <MapFrame lat={chosen?.lat} lng={chosen?.lng} label={chosen?.name} />
              <PlaceList places={hospitals.places} selected={chosen} onSelect={setChosen} t={t} />
              <p className="muted small">{t("nearby.source", { s: hospitals.source })}</p>
            </>
          )}
        </section>

        <section className="panel" aria-labelledby="amb-h">
          <h2 id="amb-h">{t("emergency.ambulanceTitle")}</h2>
          {!amb && (
            <>
              <p>{t("emergency.ambulanceLead")}</p>
              <button type="button" className="btn btn-alarm btn-block" onClick={sos} disabled={busy}>
                {busy ? t("common.loading") : t("emergency.requestAmbulance")}
              </button>
              <p className="muted small">{t("emergency.simNote")}</p>
            </>
          )}
          {amb && <AmbulanceTracker eventId={event.id} initial={amb} />}
          {matchedAid && <div className="first-aid"><strong>{matchedAid.title}</strong><p>{matchedAid.text}</p></div>}
        </section>
      </div>

      <section className="panel" aria-labelledby="fa-h">
        <h2 id="fa-h">{t("emergency.firstAid")}</h2>
        <div className="fa-list">
          {firstAid.map((f) => (
            <details key={f.title} open={matchedAid?.title === f.title}>
              <summary>{f.title}</summary>
              <p>{f.text}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="row em-close">
        <button type="button" className="btn" onClick={() => close("resolved")}>{t("emergency.safeNow")}</button>
        <button type="button" className="btn btn-quiet" onClick={() => close("cancelled")}>{t("emergency.falseAlarm")}</button>
      </div>
    </div>
  );
}

function LocationState({ geo }) {
  const { t } = useI18n();
  if (geo.status === "asking" || geo.status === "idle") return <p className="muted">{t("emergency.locating")}</p>;
  if (geo.status === "ok") return <p className="muted small">{t("emergency.located", { a: Math.round(geo.coords.accuracy || 0) })}</p>;
  return (
    <div className="note note-error">
      <span>{geo.status === "unsupported" ? t("emergency.noGeo") : t("emergency.denied")}</span>
      <button type="button" className="link-btn" onClick={geo.request}>{t("common.retry")}</button>
    </div>
  );
}

const STEPS = ["assigned", "en_route", "arrived"];

function AmbulanceTracker({ eventId, initial }) {
  const { t } = useI18n();
  const [amb, setAmb] = useState(initial);
  const [mapTick, setMapTick] = useState(0);
  const timer = useRef(null);

  const poll = useCallback(() => {
    api(`/emergency/ambulance/${eventId}`).then(setAmb).catch(() => {});
  }, [eventId]);

  useEffect(() => {
    if (amb.mode !== "simulated" || amb.status === "arrived") return undefined;
    timer.current = setInterval(poll, 3000);
    return () => clearInterval(timer.current);
  }, [poll, amb.mode, amb.status]);

  useEffect(() => {
    const id = setInterval(() => setMapTick((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, []);

  if (amb.mode !== "simulated") {
    return <div className="note note-error"><span>{t("emergency.callOnly")}</span><a className="btn btn-alarm" href="tel:108">{t("emergency.call108")}</a></div>;
  }
  const mins = Math.floor((amb.eta_seconds || 0) / 60);
  const secs = (amb.eta_seconds || 0) % 60;
  const pct = Math.round((amb.progress || 0) * 100);
  return (
    <div className="tracker">
      <span className="badge badge-now">{t("emergency.simulated")}</span>
      <ol className="amb-steps">
        {STEPS.map((s) => (
          <li key={s} className={STEPS.indexOf(s) <= STEPS.indexOf(amb.status) ? "done" : ""}>{t(`emergency.st.${s}`)}</li>
        ))}
      </ol>
      <svg className="route" viewBox="0 0 300 40" role="img" aria-label={t("emergency.progress", { p: pct })}>
        <line x1="12" y1="20" x2="288" y2="20" stroke="var(--line)" strokeWidth="4" strokeLinecap="round" />
        <line x1="12" y1="20" x2={12 + 2.76 * pct} y2="20" stroke="var(--alarm)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="12" cy="20" r="7" fill="var(--neem)" />
        <circle cx="288" cy="20" r="7" fill="var(--haldi)" />
        <g transform={`translate(${12 + 2.76 * pct - 11}, 9)`}>
          <rect width="22" height="14" rx="3" fill="#fff" stroke="var(--alarm)" strokeWidth="2" />
          <path d="M8 7h6M11 4v6" stroke="var(--alarm)" strokeWidth="2" />
        </g>
      </svg>
      <div className="route-labels small"><span>{amb.base?.name}</span><span>{t("emergency.you")}</span></div>
      <dl className="amb-facts">
        <div><dt>{t("emergency.eta")}</dt><dd>{amb.status === "arrived" ? t("emergency.st.arrived") : `${mins}:${String(secs).padStart(2, "0")}`}</dd></div>
        <div><dt>{t("emergency.distance")}</dt><dd>{t("nearby.km", { n: amb.remaining_km })}</dd></div>
        <div><dt>{t("emergency.vehicle")}</dt><dd>{amb.vehicle_number}</dd></div>
        <div><dt>{t("emergency.crew")}</dt><dd>{amb.crew}</dd></div>
      </dl>
      {amb.location && <MapFrame key={mapTick} lat={amb.location.lat} lng={amb.location.lng} label="Ambulance" zoom={14} />}
      <a className="btn btn-alarm btn-block" href="tel:108">{t("emergency.call108")}</a>
    </div>
  );
}
