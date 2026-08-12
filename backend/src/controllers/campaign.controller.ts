import { Request, Response } from "express";
import { CampaignService } from "../services/campaign.service";

export class CampaignController {
  static async getCampaigns(req: Request, res: Response) {
    try {
      const campaigns = await CampaignService.getCampaigns();
      res.json(campaigns);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve campaigns" });
    }
  }

  static async getCoupons(req: Request, res: Response) {
    try {
      const coupons = await CampaignService.getCoupons();
      res.json(coupons);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve coupons" });
    }
  }

  static async createCampaign(req: Request, res: Response) {
    try {
      const campaign = await CampaignService.createCampaign(req.body);
      res.status(201).json(campaign);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to create campaign" });
    }
  }

  static async claimCoupon(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { email } = req.body;
      const claimed = await CampaignService.claimCoupon(id as string, email);
      res.json(claimed);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to claim coupon", requiresRegistration: !!e.requiresRegistration });
    }
  }

  static async getMyCoupons(req: Request, res: Response) {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "Missing userId query parameter" });
      }
      const coupons = await CampaignService.getMyCoupons(userId);
      res.json(coupons);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve coupons" });
    }
  }

  static async updateCampaign(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const campaign = await CampaignService.updateCampaign(id as string, req.body);
      if (campaign) {
        res.json(campaign);
      } else {
        res.status(404).json({ error: "Campaign not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to update campaign" });
    }
  }

  static async deleteCampaign(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const success = await CampaignService.deleteCampaign(id as string);
      if (success) {
        res.json({ success: true, message: "Campaign deleted successfully" });
      } else {
        res.status(404).json({ error: "Campaign not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to delete campaign" });
    }
  }
}

