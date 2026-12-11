import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth.jsx";
import { I18nProvider } from "./i18n/index.jsx";
import Layout from "./components/Layout.jsx";
import { Loading } from "./components/ui.jsx";
import Home from "./pages/Home.jsx";
import { Signin, Signup } from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Doctors from "./pages/Doctors.jsx";
import Symptoms from "./pages/Symptoms.jsx";
import Profile, { NotFound } from "./pages/Profile.jsx";
import Assistant from "./pages/Assistant.jsx";
import History from "./pages/History.jsx";
import Emergency from "./pages/Emergency.jsx";
import Nearby from "./pages/Nearby.jsx";
// 

function Protected({ children }) {
  const { patient, checking } = useAuth();
  const location = useLocation();
  if (checking) return <Loading />;
  if (!patient) return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="signup" element={<Signup />} />
              <Route path="signin" element={<Signin />} />
              <Route path="app" element={<Protected><Dashboard /></Protected>} />
              <Route path="app/doctors" element={<Protected><Doctors /></Protected>} />
              <Route path="app/symptoms" element={<Protected><Symptoms /></Protected>} />
              <Route path="app/profile" element={<Protected><Profile /></Protected>} />
              <Route path="app/assistant" element={<Protected><Assistant /></Protected>} />
              <Route path="app/history" element={<Protected><History /></Protected>} />
              <Route path="app/emergency" element={<Protected><Emergency /></Protected>} />
              <Route path="app/nearby" element={<Protected><Nearby /></Protected>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
