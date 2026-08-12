import { Request, Response } from "express";
import { PricingService } from "../services/pricing.service";

export class PricingController {
  static async getPricing(req: Request, res: Response) {
    try {
      const pricing = await PricingService.getPricing();
      res.json(pricing);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve pricing" });
    }
  }

  static async updatePricing(req: Request, res: Response) {
    const timestamp = new Date().toISOString();
    try {
      console.log(`[${timestamp}] [CONTROLLER] POST /api/pricing - Bulk Update Request`);
      const pricing = await PricingService.updatePricing(req.body);
      console.log(`[${timestamp}] [CONTROLLER] Bulk Update Success - Returning updated state`);
      res.json(pricing);
    } catch (e: any) {
      console.error(`[${timestamp}] [CONTROLLER] Bulk Update Failed:`, e.message);
      res.status(500).json({ error: e.message || "Failed to update pricing" });
    }
  }

  static async updateService(req: Request, res: Response) {
    const timestamp = new Date().toISOString();
    const id = req.params.id as string;
    try {
      console.log(`[${timestamp}] [CONTROLLER] PUT /api/pricing/${id} - Partial Update Request`);
      const pricing = await PricingService.updateService(id, req.body);
      console.log(`[${timestamp}] [CONTROLLER] Partial Update Success for ${id}`);
      res.json(pricing);
    } catch (e: any) {
      console.error(`[${timestamp}] [CONTROLLER] Partial Update Failed for ${id}:`, e.message);
      res.status(500).json({ error: e.message || "Failed to update service" });
    }
  }

  static async deleteService(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      console.log(`Delete Service Request Received for ID: ${id}`);
      const pricing = await PricingService.deleteService(id);
      console.log("Service Deleted and Pricing Returned to Client");
      res.json(pricing);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to delete service" });
    }
  }

  static async toggleService(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      console.log(`Toggle Service Request Received for ID: ${id}`);
      const pricing = await PricingService.toggleService(id);
      console.log("Service Toggled and Pricing Returned to Client");
      res.json(pricing);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to toggle service" });
    }
  }

  static async getSettings(req: Request, res: Response) {
    try {
      const settings = await PricingService.getSettings();
      res.json(settings);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve settings" });
    }
  }

  static async updateSettings(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const settings = await PricingService.updateSettings(req.body, user);
      res.json(settings);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to update settings" });
    }
  }
}
