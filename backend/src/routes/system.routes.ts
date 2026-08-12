import { Router } from "express";
import { SystemController } from "../controllers/system.controller";
import { Validator } from "../validators";
import { authenticate, verifyDBA } from "../middlewares/auth.middleware";

const router = Router();

router.get("/state", SystemController.getFullState);
router.post("/seed", SystemController.seedState);
router.post("/cleanup", Validator.cleanup, SystemController.cleanup);

// New Data Lifecycle & Cleanup endpoints (Only accessible to DBA)
router.get("/maintenance/stats", authenticate, verifyDBA, SystemController.getMaintenanceStats);
router.post("/maintenance/cleanup", authenticate, verifyDBA, SystemController.runManualCleanup);
router.post("/maintenance/optimize", authenticate, verifyDBA, SystemController.runOptimize);

export default router;

