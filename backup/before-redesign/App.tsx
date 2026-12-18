import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { AppProvider } from "./context/AppContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LandingPage from "./pages/LandingPage";
import ShowroomPage from "./pages/ShowroomPage";
import VehiclesPage from "./pages/VehiclesPage";
import MarketplacePage from "./pages/MarketplacePage";
import AccessoriesPage from "./pages/AccessoriesPage";
import AuctionPage from "./pages/AuctionPage";
import AboutPage from "./pages/AboutPage";
import CarDetailPage from "./pages/CarDetailPage";
import AdminPage from "./pages/AdminPage";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Layout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <div style={{ position: "relative", zIndex: 5, marginTop: -70 }}>
        <Footer />
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollTop />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<LandingPage />} />
          <Route path="/vehicles" element={<VehiclesPage />} />
            
            <Route path="/showroom" element={<ShowroomPage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/markets" element={<Navigate to="/marketplace" replace />} />
            <Route path="/accessories" element={<AccessoriesPage />} />
            <Route path="/auctions" element={<AuctionPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/car/:id" element={<CarDetailPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}
