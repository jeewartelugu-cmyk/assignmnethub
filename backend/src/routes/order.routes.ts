import { Router } from "express";
import { OrderController } from "../controllers/order.controller";
import { Validator } from "../validators";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/my-orders", OrderController.getMyOrders);
router.get("/", OrderController.getOrders);
router.get("/:id", OrderController.getOrderById);
router.post("/", Validator.createOrder, OrderController.createOrder);
router.patch("/:id/status", OrderController.updateStatus);
router.post("/:id/accept", OrderController.writerAccept);
router.post("/:id/reject", OrderController.writerReject);
router.post("/:id/complete", OrderController.writerComplete);
router.put("/:id", OrderController.updateOrder);
router.delete("/:id", OrderController.deleteOrder);
router.post("/:id/messages", OrderController.addMessage);
router.post("/:id/working-files", OrderController.uploadWorkingFiles);
router.post("/:id/deliver", OrderController.deliverOrder);
router.post("/:id/revision", OrderController.requestRevision);
router.post("/:id/revision/:revId/resolve", OrderController.resolveRevision);
router.post("/:id/received", OrderController.confirmReceived);
router.post("/:id/force-received", OrderController.forceConfirmReceived);


export default router;
