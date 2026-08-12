import { Router } from "express";
import { ChatController } from "../controllers/chat.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// Order Chat Routes
router.get("/order/:orderId", authenticate, ChatController.getOrderChatMessages);
router.post("/order/:orderId", authenticate, ChatController.sendOrderChatMessage);

// Writer Community Chat Routes
router.get("/writer-community", authenticate, ChatController.getWriterCommunityMessages);
router.post("/writer-community", authenticate, ChatController.sendWriterCommunityMessage);
router.post("/writer-community/:messageId/pin", authenticate, ChatController.togglePinMessage);

export default router;
