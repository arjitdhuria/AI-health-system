import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";

/** Turns an ApiError into a message in the current language. */
export function useErrorText() {
  const { t } = useI18n();
  return (err) => {
    if (!err) return null;
    if (err.kind === "network") return t("errors.network");
    return err.message || t("errors.generic");
  };
}

export function ErrorNote({ error, onRetry }) {
  const { t } = useI18n();
  const text = useErrorText()(error);
  if (!text) return null;
  return (
    <div className="note note-error" role="alert">
      <span>{text}</span>
      {onRetry && <button type="button" className="link-btn" onClick={onRetry}>{t("common.retry")}</button>}
    </div>
  );
}

export function Loading() {
  const { t } = useI18n();
  return <p className="muted loading" aria-live="polite">{t("common.loading")}</p>;
}

/** Seven-day schedule strip: filled cells are working days, today is outlined. */
export function WeekStrip({ days, highlight }) {
  const { t } = useI18n();
  const short = t("days.short");
  const long = t("days.long");
  const today = (new Date().getDay() + 6) % 7;
  return (
    <ol className="week" aria-label={t("doctors.week")}>
      {short.map((d, i) => {
        const on = days.includes(i);
        return (
          <li key={i}
              className={`week-day${on ? " on" : ""}${i === today ? " today" : ""}${i === highlight ? " picked" : ""}`}
              title={long[i]}>
            <span aria-hidden="true">{d}</span>
            <span className="sr-only">{long[i]}: {on ? "✓" : "–"}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Six single-digit boxes with paste and backspace support. */
export function OtpInput({ value, onChange, disabled, autoFocus }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");

  useEffect(() => { if (autoFocus) refs.current[0]?.focus(); }, [autoFocus]);

  const setAt = (i, ch) => {
    const arr = value.padEnd(6, " ").split("");
    arr[i] = ch;
    onChange(arr.join("").replace(/\s+$/, "").replace(/\s/g, ""));
  };

  return (
    <div className="otp" role="group" aria-label="OTP">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          disabled={disabled}
          value={d.trim()}
          onChange={(e) => {
            const ch = e.target.value.replace(/\D/g, "").slice(-1);
            if (!ch) return;
            setAt(i, ch);
            refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (digits[i].trim()) setAt(i, " ");
              else if (i > 0) { setAt(i - 1, " "); refs.current[i - 1]?.focus(); }
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            if (pasted) {
              e.preventDefault();
              onChange(pasted);
              refs.current[Math.min(pasted.length, 5)]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}

export function useCountdown(seconds) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return [left, setLeft];
}
