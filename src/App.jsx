import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { blockUser, fetchBlockState, reportUser } from "./lib/blocks";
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
import { setHiddenPersonIds } from "@/features/network/services/networkStore";
import AdminPage from "./pages/AdminPage";
import AdminCoursesPage from "./pages/admin/AdminCoursesPage";
import AdminOpportunitiesPage from "./pages/admin/AdminOpportunitiesPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";
import AdminSupportPage from "./pages/admin/AdminSupportPage";
import NotFoundPage from "./pages/NotFoundPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";

function ProtectedRoute({ children, allowOnboarding = false, adminOnly = false }) {
  const { user, loading, needsOnboarding, isAdmin } = useAuth();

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

  const isPasswordUser = user.providerData?.some((provider) => provider.providerId === "password");
  if (isPasswordUser && !user.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (needsOnboarding && !allowOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  if (adminOnly) {
    if (!isAdmin) return <Navigate to="/app/dashboard" replace />;
  }

  return children;
}

function ShellBridge() {
  const { user, profile, blockedIds, blockedByIds, refreshBlocks, showToast } = useAuth();

  useEffect(() => {
    const stage = profile?.stage || "student";
    void setActiveStage(stage);

    // Keep the Network feature's reads filtered by blocks in both directions.
    setHiddenPersonIds([...blockedIds, ...blockedByIds]);

    window.__cm = {
      ...(window.__cm || {}),
      getUserSignals: async () => ({
        id: user?.uid || "me",
        name: profile?.displayName || user?.displayName || "You",
        email: profile?.email || user?.email || "",
        stage,
        city: profile?.city || undefined,
        skills: Array.isArray(profile?.skills) ? profile.skills : [],
        interests: Array.isArray(profile?.interests) ? profile.interests : [],
        learningTopics: Array.isArray(profile?.interests) ? profile.interests : [],
      }),
      getNetworkContext: () => ({
        uid: user?.uid || "",
        profile: {
          uid: user?.uid || "",
          displayName: profile?.displayName || user?.displayName || "",
          photoURL: profile?.photoURL || "",
          subRole: profile?.subRole || "",
          headline: profile?.headline || "",
          education: profile?.education || "",
          experience: profile?.experience || "",
          stage,
          city: profile?.city || "",
          state: profile?.state || "",
          country: profile?.country || "",
          bio: profile?.bio || "",
          interests: Array.isArray(profile?.interests) ? profile.interests : [],
          skills: Array.isArray(profile?.skills) ? profile.skills : [],
          xp: Number(profile?.xp) || 0,
          streak: Number(profile?.streak) || 0,
          communityDiscoverable: Boolean(profile?.communityDiscoverable),
          isSample: Boolean(profile?.isSample),
        },
        showToast,
      }),
      // Safety bridge used by the typed Network feature pages, which cannot
      // import the plain-JS auth context directly without losing types.
      getBlockedIds: () => [...blockedIds, ...blockedByIds],
      loadBlockedIds: async () => {
        if (!user) return [];
        try {
          const state = await fetchBlockState(user.uid);
          return [...state.blocked, ...state.blockedBy];
        } catch {
          return [...blockedIds, ...blockedByIds];
        }
      },
      blockPerson: async (targetId, targetName) => {
        if (!user) return false;
        try {
          await blockUser(user.uid, targetId, targetName);
          await refreshBlocks();
          showToast(`${targetName || "This person"} is blocked. Their content is hidden from you.`);
          return true;
        } catch {
          showToast("Could not block this person. Blocks may need rules deployed.", "error");
          return false;
        }
      },
      reportPerson: async ({ targetId, targetName, reason, details }) => {
        if (!user) return false;
        try {
          await reportUser({
            reporterId: user.uid,
            reporterEmail: profile?.email || user.email || "",
            targetId,
            targetName,
            reason,
            details,
          });
          showToast("Report submitted. An admin will review it.");
          return true;
        } catch {
          showToast("Could not submit report. Reporting may need rules deployed.", "error");
          return false;
        }
      },
    };
    window.dispatchEvent(new CustomEvent("cm:auth-updated"));
  }, [user, profile, blockedIds, blockedByIds, refreshBlocks, showToast]);

  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppProvider>
          <ShellBridge />
          <BrowserRouter>
          <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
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
                <ProfilePage view="profile" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/profile/support"
            element={
              <ProtectedRoute>
                <ProfilePage view="support" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/profile/privacy"
            element={<Navigate to="/app/profile/support" replace />}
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
                    headerTitle="Networking"
                    headerSubtitle="Connect with friends, manage requests, and discover peers on your track"
                  >
                    {route.element}
                  </AppShell>
                </ProtectedRoute>
              }
            />
          ))}
          <Route
            path="/app/admin"
            element={<Navigate to="/app/admin/courses" replace />}
          />
          {[
            { path: "/app/admin/courses", element: <AdminCoursesPage /> },
            { path: "/app/admin/opportunities", element: <AdminOpportunitiesPage /> },
            { path: "/app/admin/users", element: <AdminUsersPage /> },
            { path: "/app/admin/reports", element: <AdminReportsPage /> },
            { path: "/app/admin/support", element: <AdminSupportPage /> },
            { path: "/app/admin/roles", element: <AdminPage /> },
          ].map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <ProtectedRoute adminOnly>
                  {route.element}
                </ProtectedRoute>
              }
            />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
