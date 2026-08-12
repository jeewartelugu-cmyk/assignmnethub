import { Router } from "express";
import authRoutes from "./auth.routes";
import orderRoutes from "./order.routes";
import pricingRoutes from "./pricing.routes";
import campaignRoutes from "./campaign.routes";
import collegeRoutes from "./college.routes";
import applicationRoutes from "./application.routes";
import userRoutes from "./user.routes";
import ticketRoutes from "./ticket.routes";
import notificationRoutes from "./notification.routes";
import systemRoutes from "./system.routes";
import uploadRoutes from "./upload.routes";
import salaryRoutes from "./salary.routes";
import chatRoutes from "./chat.routes";

const router = Router();

router.use("/login", authRoutes);
router.use("/orders", orderRoutes);
router.use("/salaries", salaryRoutes);
router.use("/chat", chatRoutes);
router.use("/", pricingRoutes); // Handles /pricing and /settings directly
router.use("/", campaignRoutes); // Handles /campaigns and /my-coupons directly
router.use("/colleges", collegeRoutes);
router.use("/applications", applicationRoutes);
router.use("/writer-applications", applicationRoutes);
router.use("/users", userRoutes);
router.use("/tickets", ticketRoutes);
router.use("/notifications", notificationRoutes);
router.use("/", systemRoutes); // Handles /state, /seed, and /cleanup directly
router.use("/upload", uploadRoutes);

export default router;
