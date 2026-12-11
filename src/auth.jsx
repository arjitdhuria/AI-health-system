import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api.js";
import { useI18n } from "./i18n/index.jsx";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setLang } = useI18n();
  const [patient, setPatient] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [sessionEnded, setSessionEnded] = useState(false);

  const clear = useCallback(() => {
    setToken(null);
    setPatient(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear();
      setSessionEnded(true);
    });
  }, [clear]);

  // Restore an existing session on page load.
  useEffect(() => {
    if (!getToken()) return;
    api("/me")
      .then((p) => { setPatient(p); setLang(p.language); })
      .catch(() => clear())
      .finally(() => setChecking(false));
  }, [clear, setLang]);

  const login = useCallback((tokenResponse) => {
    setToken(tokenResponse.access_token);
    setPatient(tokenResponse.patient);
    setLang(tokenResponse.patient.language);
    setSessionEnded(false);
  }, [setLang]);

  const logout = useCallback(async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch { /* token may be expired */ }
    clear();
  }, [clear]);

  const update = useCallback(async (changes) => {
    const p = await api("/me", { method: "PATCH", body: changes });
    setPatient(p);
    return p;
  }, []);

  const value = useMemo(() => ({
    patient, setPatient, checking, login, logout, update, sessionEnded, setSessionEnded,
  }), [patient, checking, login, logout, update, sessionEnded]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
