import { useI18n } from "../i18n/index.jsx";
import { WeekStrip } from "./ui.jsx";

const LANG_GLYPH = { en: "A", hi: "अ", pa: "ਅ" };

export default function DoctorCard({ doctor, day, compact = false }) {
  const { t } = useI18n();
  const longDays = t("days.long");
  const workDays = [...new Set(doctor.slots.map((s) => s.day_of_week))];
  const shown = day == null ? doctor.slots : doctor.slots.filter((s) => s.day_of_week === day);
  const hours = [...new Set(shown.map((s) => `${s.start_time}–${s.end_time}`))].join(", ");

  return (
    <article className={`doctor${compact ? " doctor-compact" : ""}`}>
      <div className="doctor-main">
        <h3>{doctor.name}</h3>
        <p className="doctor-dept">{t(`departments.${doctor.department.code}`)}</p>
        {!compact && (
          <p className="doctor-meta">
            <span>{doctor.qualification}</span>
            <span>{t("doctors.years", { n: doctor.experience_years })}</span>
            <span>{t("doctors.room", { r: doctor.room })}</span>
            <span>{t("doctors.fee", { n: doctor.consultation_fee })}</span>
          </p>
        )}
        <p className="doctor-langs" aria-label={t("doctors.language")}>
          {doctor.languages.map((l) => (
            <span key={l} className={`lang-chip lang-${l}`} title={t(`lang.${l}`)}>{LANG_GLYPH[l]}</span>
          ))}
        </p>
      </div>
      <div className="doctor-when">
        {doctor.on_leave ? <span className="badge badge-off">{t("doctors.onLeave")}</span>
          : doctor.available_now && <span className="badge badge-now">{t("doctors.availableNow")}</span>}
        <WeekStrip days={workDays} highlight={day} />
        <p className="doctor-hours">
          {day != null && <span>{longDays[day]} </span>}
          <strong>{hours}</strong>
        </p>
      </div>
    </article>
  );
}
