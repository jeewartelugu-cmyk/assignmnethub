import { Router } from "express";
import { NotificationController } from "../controllers/notification.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { Validator } from "../validators";

const router = Router();

router.use(authenticate);

router.get("/", NotificationController.getNotifications);
router.post("/", Validator.createNotification, NotificationController.createNotification);
router.put("/:id/read", NotificationController.markAsRead);
router.put("/readAll/:userId", NotificationController.readAll);

export default router;
