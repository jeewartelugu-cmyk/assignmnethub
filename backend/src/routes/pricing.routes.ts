import { Router } from "express";
import { PricingController } from "../controllers/pricing.controller";
import { authenticate, verifyDBA } from "../middlewares/auth.middleware";

const router = Router();

// Public read endpoints
router.get("/pricing", PricingController.getPricing);
router.get("/settings", PricingController.getSettings);

// Protected modification endpoints
router.post("/pricing", authenticate, verifyDBA, PricingController.updatePricing);
router.put("/pricing/:id", authenticate, verifyDBA, PricingController.updateService);
router.delete("/pricing/:id", authenticate, verifyDBA, PricingController.deleteService);
router.patch("/pricing/:id/toggle", authenticate, verifyDBA, PricingController.toggleService);
router.post("/settings", authenticate, verifyDBA, PricingController.updateSettings);

export default router;
