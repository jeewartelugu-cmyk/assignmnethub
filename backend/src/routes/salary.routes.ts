import { Router } from "express";
import { SalaryController } from "../controllers/salary.controller";
import { authenticate, verifyDBA } from "../middlewares/auth.middleware";

const router = Router();

// Writer Endpoints
router.get("/writer/salary", authenticate, SalaryController.getWriterSalary);
router.get("/writer/salary/logs", authenticate, SalaryController.getWriterSalaryLogs);
router.get("/writer/payment-details", authenticate, SalaryController.getWriterPaymentDetails);
router.put("/writer/payment-details", authenticate, SalaryController.updateWriterPaymentDetails);
router.delete("/writer/payment-details", authenticate, SalaryController.deleteWriterPaymentDetails);
router.delete("/writer/payment-details/:writerId", authenticate, verifyDBA, SalaryController.deleteWriterPaymentDetails);

// DBA Endpoints
router.get("/dba/salaries", authenticate, verifyDBA, SalaryController.getAllSalaries);
router.get("/dba/payment-details", authenticate, verifyDBA, SalaryController.getAllPaymentDetails);
router.patch("/dba/salaries/:paymentId/pay", authenticate, verifyDBA, SalaryController.processPayment);

export default router;
