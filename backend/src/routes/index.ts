import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import categoryRoutes from "../modules/categories/category.routes.js";
import productRoutes from "../modules/products/product.routes.js";
import serviceRoutes from "../modules/services/service.routes.js";
import doctorRoutes from "../modules/doctors/doctor.routes.js";
import promoRoutes from "../modules/promos/promo.routes.js";
import orderRoutes from "../modules/orders/order.routes.js";
import appointmentRoutes from "../modules/appointments/appointment.routes.js";
import contactRoutes from "../modules/contact/contact.routes.js";
import settingRoutes from "../modules/settings/setting.routes.js";
import paymentRoutes from "../modules/payments/payment.routes.js";
import adminRoutes from "./admin.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    service: "lumen-eyecare-api",
    timestamp: new Date().toISOString(),
  });
});

// Public storefront API
router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/products", productRoutes);
router.use("/services", serviceRoutes);
router.use("/doctors", doctorRoutes);
router.use("/promos", promoRoutes);
router.use("/orders", orderRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/contact", contactRoutes);
router.use("/settings", settingRoutes);
router.use("/payments", paymentRoutes);

// Protected admin API
router.use("/admin", adminRoutes);

export default router;
