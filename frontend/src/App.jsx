import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import AppShell from "./components/layout/AppShell";
import AuthLayout from "./components/layout/AuthLayout";

import { pages, prefetchPages } from "./routes/lazyPages";

import "./App.css";

const { Pantry, Login, Register, ForgotPassword, ResetPassword, VerifyOtp, UseFirst, History, Analytics, Dashboard, AIChat, Profile, ScanFood } = pages;

// Development-only design-system preview. import.meta.env.DEV is false in
// production builds, so the page and its code are dropped from the bundle.
const DesignSystemPreview = import.meta.env.DEV
  ? lazy(() => import("./pages/DesignSystemPreview"))
  : null;

// Phase 8C: public pages share AuthLayout; protected pages share AppShell.
// Route paths are unchanged.
function App() {
  useEffect(() => {
    // The first screen is up: quietly fetch the other pages.
    const timer = setTimeout(prefetchPages, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
        </Route>

        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Pantry />} />
          <Route path="/use-first" element={<UseFirst />} />
          <Route path="/history" element={<History />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/ai" element={<AIChat />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/scan" element={<ScanFood />} />
        </Route>

        {DesignSystemPreview && (
          <Route
            path="/design-system"
            element={
              <Suspense fallback={null}>
                <DesignSystemPreview />
              </Suspense>
            }
          />
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
