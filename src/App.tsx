import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LandingPage from "./pages/LandingPage";
import ShowroomPage from "./pages/ShowroomPage";
import VehiclesPage from "./pages/VehiclesPage";
import MarketplacePage from "./pages/MarketplacePage";
import AccessoriesPage from "./pages/AccessoriesPage";
const AuctionPage = lazy(() => import("./pages/AuctionPage"));
import AboutPage from "./pages/AboutPage";
import CarDetailPage from "./pages/CarDetailPage";
import AdminPage from "./pages/AdminPage";
import FeedbackPage from "./pages/FeedbackPage";
import TermsPage from "./pages/TermsPage";
import DashboardPage from "./pages/DashboardPage";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage } from "./pages/AuthPages";
import { AppErrorBoundary, ForbiddenPage, NotFoundPage, ServerErrorPage } from "./pages/ErrorPages";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Layout() {
  const { pathname } = useLocation();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  return (
    <div className="motor-shell" data-route={pathname.split("/")[1] || "home"}>
      <Navbar />
      <AppErrorBoundary key={pathname}><Outlet /></AppErrorBoundary>
      {!isAdmin && pathname !== "/auctions" && <Footer />}
    </div>
  );
}

/* Client-side guard. The server checks the admin role again for every admin API call. */
function AdminRoute({ children }: { children: ReactNode }) {
  const { user, authLoading } = useApp();
  const { pathname } = useLocation();
  if (authLoading) {
    return (
      <main className="wrap page">
        <div className="account-loading">Checking access...</div>
      </main>
    );
  }
  if (!user) {
    return <Navigate to={"/login?next=" + encodeURIComponent(pathname)} replace />;
  }
  if (user.role !== "admin") {
    return <ForbiddenPage />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollTop />
        <AppErrorBoundary>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/showroom" element={<ShowroomPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/markets" element={<Navigate to="/marketplace" replace />} />
              <Route path="/accessories" element={<AccessoriesPage />} />
              <Route path="/auctions" element={<Suspense fallback={<main className="account-loading">Opening auctions…</main>}><AuctionPage /></Suspense>} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/car/:id" element={<CarDetailPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/terms" element={<TermsPage />} />

              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route path="/403" element={<ForbiddenPage />} />
              <Route path="/500" element={<ServerErrorPage />} />

              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AppErrorBoundary>
      </AppProvider>
    </BrowserRouter>
  );
}
