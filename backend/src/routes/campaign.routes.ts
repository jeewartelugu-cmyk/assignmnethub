import { Router } from "express";
import { CampaignController } from "../controllers/campaign.controller";
import { Validator } from "../validators";

const router = Router();

router.get("/campaigns", CampaignController.getCampaigns);
router.get("/coupons", CampaignController.getCoupons);
router.post("/campaigns", Validator.createCampaign, CampaignController.createCampaign);
router.put("/campaigns/:id", CampaignController.updateCampaign);
router.delete("/campaigns/:id", CampaignController.deleteCampaign);
router.post("/campaigns/:id/claim", Validator.claimCampaign, CampaignController.claimCoupon);
router.get("/my-coupons", CampaignController.getMyCoupons);

export default router;
