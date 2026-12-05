import { useEffect } from "react";
import { Routes, Route, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";

import Home from "./pages/Home";
import Services from "./pages/Services";
import BookAppointment from "./pages/BookAppointment";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import Track from "./pages/Track";
import About from "./pages/About";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import { useSettingsStore } from "./store/useSettingsStore";

import AdminLogin from "./admin/auth/AdminLogin";
import AdminProtectedRoute from "./admin/auth/AdminProtectedRoute";
import AdminShell from "./admin/layouts/AdminShell";
import AdminDashboard from "./admin/pages/Dashboard";
import AdminOrders from "./admin/pages/Orders";
import AdminProducts from "./admin/pages/Products";
import AdminCategories from "./admin/pages/Categories";
import AdminAppointments from "./admin/pages/Appointments";
import AdminMessages from "./admin/pages/Messages";
import AdminServices from "./admin/pages/Services";
import AdminDoctors from "./admin/pages/Doctors";
import AdminPromos from "./admin/pages/Promos";
import AdminSettings from "./admin/pages/Settings";
import AdminNotBuilt from "./admin/pages/NotBuilt";

/** Public storefront chrome. Shoppers never sign in — checkout is guest-only. */
function StorefrontLayout() {
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);

  // Store info, delivery charges, tax and payment options come from Admin → Settings.
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return (
    <div className="app-shell">
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 2800,
          style: {
            background: "#0a2f3c",
            color: "#fefcf9",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: "0.875rem",
            fontWeight: 600,
            borderRadius: "12px",
            padding: "12px 16px",
          },
          success: { iconTheme: { primary: "#e8a64c", secondary: "#0a2f3c" } },
        }}
      />
      <Routes>
        {/* Owner-only admin panel (has its own layout). */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminShell />
            </AdminProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="doctors" element={<AdminDoctors />} />
          <Route path="promos" element={<AdminPromos />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<AdminNotBuilt />} />
        </Route>

        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/book-appointment" element={<BookAppointment />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:productId" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-confirmation" element={<OrderConfirmation />} />
          <Route path="/track" element={<Track />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
