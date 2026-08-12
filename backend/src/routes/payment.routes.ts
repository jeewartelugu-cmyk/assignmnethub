import { Router } from "express";
import { PaymentController } from "../controllers/payment.controller";

const router = Router();

router.get("/", PaymentController.getSalaries);
router.post("/", PaymentController.addSalaries);

export default router;
