import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppShell from "./components/AppShell";
import { AppProvider } from "./context/AppContext";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import OnboardingPage from "./pages/OnboardingPage";
import DashboardPage from "./pages/DashboardPage";
import LearnPage from "./pages/LearnPage";
import GoalsPage from "./pages/GoalsPage";
import Feed from "./pages/Feed";
import WorldPage from "./pages/WorldPage";
import FinancePage from "./components/finance/FinancePage";
import ProfilePage from "./pages/ProfilePage";
import { opportunityRoutes } from "@/features/opportunities/routes";
import { networkRoutes } from "@/features/network/routes";
import { setActiveStage } from "@/features/_shared/shellAdapter";
import AdminPage from "./pages/AdminPage";

function ProtectedRoute({ children, allowOnboarding = false, adminOnly = false }) {
  const { user, profile, loading, needsOnboarding } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen cm-bg cm-text flex items-center justify-center">
        <p className="font-body text-body-lg cm-muted">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (needsOnboarding && !allowOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  if (adminOnly) {
    const isGoogleAccount = user.providerData?.some((provider) => provider.providerId === "google.com");
    const isAdmin = profile?.isAdmin === true || user.email?.toLowerCase() === "i.doshi30@gmail.com";
    if (!isGoogleAccount || !isAdmin) return <Navigate to="/app/dashboard" replace />;
  }

  return children;
}

function ShellBridge() {
  const { user, profile } = useAuth();

  useEffect(() => {
    const stage = profile?.stage || "student";
    void setActiveStage(stage);

    window.__cm = {
      ...(window.__cm || {}),
      getUserSignals: async () => ({
        id: user?.uid || "me",
        name: profile?.displayName || user?.displayName || "You",
        email: profile?.email || user?.email || "",
        stage,
        city: profile?.city || undefined,
        skills: Array.isArray(profile?.skills) ? profile.skills : [],
      }),
    };
  }, [user, profile]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <ShellBridge />
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute allowOnboarding>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/learn"
            element={
              <ProtectedRoute>
                <LearnPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/goals"
            element={
              <ProtectedRoute>
                <GoalsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/feed"
            element={
              <ProtectedRoute>
                <Feed />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/world"
            element={
              <ProtectedRoute>
                <WorldPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/finance"
            element={
              <ProtectedRoute>
                <FinancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          {opportunityRoutes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <ProtectedRoute>
                  <AppShell
                    active="opportunities"
                    headerTitle="Opportunities"
                    headerSubtitle="Scholarships, internships, jobs, and financial products matched to your stage"
                  >
                    {route.element}
                  </AppShell>
                </ProtectedRoute>
              }
            />
          ))}
          {networkRoutes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <ProtectedRoute>
                  <AppShell
                    active="network"
                    headerTitle="Network"
                    headerSubtitle="Mentors, peers, collaborations, and your 3D connection map"
                  >
                    {route.element}
                  </AppShell>
                </ProtectedRoute>
              }
            />
          ))}
          <Route
            path="/app/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
