import { Router } from "express";
import { ApplicationController } from "../controllers/application.controller";
import { authenticate, verifyDBA } from "../middlewares/auth.middleware";

const router = Router();

// Public endpoint for submitting applications
router.post("/", ApplicationController.createApplication);
// Public: check if email already applied
router.get("/check-email", ApplicationController.checkEmail);
// Public: check if a matching college already exists (duplicate-college suggestion)
router.get("/check-college", ApplicationController.checkCollege);

// Protected endpoints for admin/DBA management
router.use(authenticate, verifyDBA);

router.get("/", ApplicationController.getApplications);
router.get("/:id", ApplicationController.getApplicationById);
router.put("/:id", ApplicationController.updateApplication);
router.patch("/:id/status", ApplicationController.updateStatus);
router.patch("/:id/move", ApplicationController.moveApplication);
router.delete("/:id", ApplicationController.deleteApplication);

export default router;
