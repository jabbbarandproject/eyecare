import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.js";

import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";
import orderAdminRoutes from "../modules/orders/order.admin.routes.js";
import appointmentAdminRoutes from "../modules/appointments/appointment.admin.routes.js";
import productAdminRoutes from "../modules/products/product.admin.routes.js";
import categoryAdminRoutes from "../modules/categories/category.admin.routes.js";
import serviceAdminRoutes from "../modules/services/service.admin.routes.js";
import doctorAdminRoutes from "../modules/doctors/doctor.admin.routes.js";
import promoAdminRoutes from "../modules/promos/promo.admin.routes.js";
import contactAdminRoutes from "../modules/contact/contact.admin.routes.js";
import settingAdminRoutes from "../modules/settings/setting.admin.routes.js";
import userRoutes from "../modules/users/user.routes.js";

const router = Router();

// Every admin endpoint requires a valid session with a staff/admin role.
router.use(authenticate);
router.use(authorize("ADMIN", "STAFF"));

router.use("/dashboard", dashboardRoutes);
router.use("/orders", orderAdminRoutes);
router.use("/appointments", appointmentAdminRoutes);
router.use("/products", productAdminRoutes);
router.use("/categories", categoryAdminRoutes);
router.use("/services", serviceAdminRoutes);
router.use("/doctors", doctorAdminRoutes);
router.use("/promos", promoAdminRoutes);
router.use("/messages", contactAdminRoutes);

// Destructive / sensitive areas are admin-only.
router.use("/settings", authorize("ADMIN"), settingAdminRoutes);
router.use("/users", authorize("ADMIN"), userRoutes);

export default router;
