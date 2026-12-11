import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, apiUpload } from "../api.js";
import { useI18n } from "../i18n/index.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";
import { InfoCard, ReportCard, TriageCard } from "../components/care.jsx";

const ACCEPT = ".txt,.pdf,.jpg,.jpeg,text/plain,application/pdf,image/jpeg";

export default function Assistant() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const cid = params.get("c");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(Boolean(cid));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [caps, setCaps] = useState(null);
  const fileRef = useRef(null);
  const endRef = useRef(null);
  const convRef = useRef(cid);

  useEffect(() => { api("/assistant/capabilities").then(setCaps).catch(() => {}); }, []);

  // Load an existing conversation (?c=id) or start fresh.
  useEffect(() => {
    if (cid === convRef.current && messages.length) return;
    convRef.current = cid;
    if (!cid) { setMessages([]); setLoading(false); return; }
    setLoading(true);
    api(`/assistant/conversations/${cid}`)
      .then((c) => setMessages(c.messages.map((m) => ({ role: m.role, content: m.content, reply: m.reply }))))
      .catch((e) => { setError(e); setParams({}, { replace: true }); })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  const receive = useCallback((res, shown) => {
    if (!convRef.current) {
      convRef.current = res.conversation_id;
      setParams({ c: res.conversation_id }, { replace: true });
    }
    setMessages((m) => [...m, ...(shown ? [{ role: "user", content: shown }] : []),
                        { role: "assistant", content: res.reply.text, reply: res.reply }]);
  }, [setParams]);

  const run = async (fn, shown) => {
    setBusy(true);
    setError(null);
    if (shown) setMessages((m) => [...m, { role: "user", content: shown, pending: true }]);
    try {
      const res = await fn();
      setMessages((m) => m.filter((x) => !x.pending));
      receive(res, shown);
    } catch (err) {
      setMessages((m) => m.filter((x) => !x.pending));
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const send = (e) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setText("");
    run(() => api("/assistant/message", { method: "POST",
                                          body: { conversation_id: convRef.current, text: value, language: lang } }), value);
  };

  const followUp = (body, shown) => run(() => api("/assistant/follow-up", {
    method: "POST", body: { conversation_id: convRef.current, language: lang, display: shown, ...body } }), shown);

  const upload = (file) => {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    if (convRef.current) form.append("conversation_id", convRef.current);
    form.append("language", lang);
    run(() => apiUpload("/assistant/upload", form), `📎 ${file.name}`);
    if (fileRef.current) fileRef.current.value = "";
  };

  const newChat = () => {
    convRef.current = null;
    setMessages([]);
    setError(null);
    setParams({}, { replace: true });
  };

  const last = messages.length ? messages[messages.length - 1] : null;
  const lastReply = last?.role === "assistant" ? last.reply : null;

  return (
    <div className="assistant">
      <header className="page-head assistant-head">
        <div>
          <h1>{t("assistant.title")}</h1>
          <p className="lead">{t("assistant.lead")}</p>
        </div>
        <div className="assistant-tools">
          <button type="button" className="btn btn-quiet" onClick={newChat} disabled={busy}>{t("assistant.newChat")}</button>
          <button type="button" className="btn btn-quiet" onClick={() => navigate("/app/history")}>{t("nav.history")}</button>
        </div>
      </header>

      <div className="chat" aria-live="polite">
        {loading ? <Loading /> : (
          <>
            <Bubble role="assistant" content={t("assistant.welcome")} />
            {messages.map((m, i) => (
              <Turn key={i} m={m} active={i === messages.length - 1 && !busy} onAnswer={followUp} />
            ))}
            {busy && <div className="bubble bubble-bot typing"><span /><span /><span /></div>}
          </>
        )}
        <div ref={endRef} />
      </div>

      <ErrorNote error={error} />

      {lastReply?.kind === "question" && lastReply.options?.length > 0 && !busy && (
        <p className="muted small hint-line">{t("assistant.orType")}</p>
      )}
      <form className="composer" onSubmit={send}>
        <button type="button" className="btn btn-quiet attach" onClick={() => fileRef.current?.click()} disabled={busy}
                title={t("assistant.attach")} aria-label={t("assistant.attach")}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.5 3.5 0 0 1 5 5l-8.6 8.6a2 2 0 0 1-2.8-2.8l7.9-7.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={(e) => upload(e.target.files?.[0])} />
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000}
                  placeholder={t("assistant.placeholder")} disabled={busy}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }} />
        <button type="submit" className="btn" disabled={busy || !text.trim()}>{t("assistant.send")}</button>
      </form>
      <p className="muted small composer-note">
        {t("assistant.fileNote")}
        {caps && <> · {t("assistant.engine", { llm: caps.llm === "none" ? t("assistant.offline") : caps.llm, ocr: caps.ocr })}</>}
      </p>
      <p className="disclaimer">{t("health.disclaimer")}</p>
    </div>
  );
}

function Bubble({ role, content, pending }) {
  return (
    <div className={`bubble ${role === "user" ? "bubble-me" : "bubble-bot"}${pending ? " pending" : ""}`}>
      {content.split("\n").map((line, i) => (line ? <p key={i}>{line}</p> : null))}
    </div>
  );
}

function Turn({ m, active, onAnswer }) {
  const r = m.reply;
  return (
    <>
      <Bubble role={m.role} content={m.content || ""} pending={m.pending} />
      {r?.kind === "question" && r.options?.length > 0 && <Options reply={r} active={active} onAnswer={onAnswer} />}
      {r?.report && <ReportCard report={r.report} />}
      {(r?.kind === "result" || r?.kind === "emergency") && r.triage && <TriageCard reply={r} />}
      {r?.kind === "info" && (r.info || r.sources?.length > 0) && <InfoCard reply={r} />}
    </>
  );
}

/** Quick replies for follow-up questions. */
function Options({ reply, active, onAnswer }) {
  const { t } = useI18n();
  const [onset, setOnset] = useState(null);
  const [severity, setSeverity] = useState(null);
  const [picked, setPicked] = useState([]);
  const onsetOpts = reply.options.filter((o) => o.value.startsWith("onset:"));
  const sevOpts = reply.options.filter((o) => o.value.startsWith("severity:"));
  const symOpts = reply.options.filter((o) => o.value.startsWith("sym:"));
  const noneOpt = reply.options.find((o) => o.value === "none");

  if (!active) return null;

  if (reply.input === "onset_severity") {
    const needOnset = onsetOpts.length > 0;
    const needSev = sevOpts.length > 0;
    const ready = (!needOnset || onset) && (!needSev || severity);
    const submit = () => {
      const body = {};
      const shown = [];
      if (onset) { body.onset_days = Number(onset.value.split(":")[1]); shown.push(onset.label); }
      if (severity) { body.severity = Number(severity.value.split(":")[1]); shown.push(severity.label); }
      onAnswer(body, shown.join(" · "));
    };
    return (
      <div className="quick">
        {needOnset && (
          <div className="quick-group" role="group" aria-label={t("assistant.since")}>
            <span className="quick-label">{t("assistant.since")}</span>
            {onsetOpts.map((o) => (
              <button key={o.value} type="button" className={`chip-btn${onset?.value === o.value ? " on" : ""}`}
                      aria-pressed={onset?.value === o.value} onClick={() => setOnset(o)}>{o.label}</button>
            ))}
          </div>
        )}
        {needSev && (
          <div className="quick-group" role="group" aria-label={t("assistant.howBad")}>
            <span className="quick-label">{t("assistant.howBad")}</span>
            {sevOpts.map((o) => (
              <button key={o.value} type="button" className={`chip-btn sev${severity?.value === o.value ? " on" : ""}`}
                      aria-pressed={severity?.value === o.value} onClick={() => setSeverity(o)}>{o.label}</button>
            ))}
          </div>
        )}
        <button type="button" className="btn" disabled={!ready} onClick={submit}>{t("assistant.continue")}</button>
      </div>
    );
  }

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <div className="quick">
      <div className="quick-group">
        {symOpts.map((o) => {
          const id = o.value.slice(4);
          return (
            <button key={o.value} type="button" className={`chip-btn${picked.includes(id) ? " on" : ""}`}
                    aria-pressed={picked.includes(id)} onClick={() => toggle(id)}>{o.label}</button>
          );
        })}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!picked.length}
                onClick={() => onAnswer({ symptoms: picked }, symOpts.filter((o) => picked.includes(o.value.slice(4))).map((o) => o.label).join(", "))}>
          {t("assistant.continue")}
        </button>
        {noneOpt && <button type="button" className="btn btn-quiet" onClick={() => onAnswer({ none: true }, noneOpt.label)}>{noneOpt.label}</button>}
      </div>
    </div>
  );
}
