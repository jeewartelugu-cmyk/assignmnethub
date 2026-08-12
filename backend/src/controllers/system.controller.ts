import { Request, Response } from "express";
import { SystemService } from "../services/system.service";
import { CleanupService } from "../services/cleanup.service";
import { successResponse, errorResponse } from "../utils/response.util";

export class SystemController {
  static async getFullState(req: Request, res: Response) {
    try {
      const state = await SystemService.getFullState();
      return successResponse(res, state, "State retrieved successfully");
    } catch (e: any) {
      console.error("[SystemController] Failed to retrieve state:", e);
      return errorResponse(res, e.message || "Failed to retrieve full state");
    }
  }

  static async seedState(req: Request, res: Response) {
    try {
      const success = await SystemService.seedState(req.body);
      return successResponse(res, { success }, "Data seeded successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to seed data");
    }
  }

  static async cleanup(req: Request, res: Response) {
    try {
      const { type, rules, performedBy } = req.body;
      const result = await SystemService.cleanup(type, rules, performedBy);
      return successResponse(res, { success: true, ...result }, "Cleanup completed successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Database cleanup failed");
    }
  }

  // Database stats for maintenance dashboard
  static async getMaintenanceStats(req: Request, res: Response) {
    try {
      const stats = await CleanupService.getStats();
      return successResponse(res, stats, "Stats retrieved successfully");
    } catch (e: any) {
      console.error("[SystemController] getMaintenanceStats failed:", e);
      return errorResponse(res, e.message || "Failed to retrieve database stats");
    }
  }

  // Trigger manual cleanup operation
  static async runManualCleanup(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const triggeredBy = user?.name || "DBA";
      const result = await CleanupService.runAutomaticCleanup(triggeredBy);
      return successResponse(res, result, "Manual cleanup completed successfully");
    } catch (e: any) {
      console.error("[SystemController] runManualCleanup failed:", e);
      return errorResponse(res, e.message || "Failed to run manual cleanup");
    }
  }

  // Optimize database collections
  static async runOptimize(req: Request, res: Response) {
    try {
      const result = await CleanupService.optimizeDatabase();
      return successResponse(res, { result }, "Database optimization completed");
    } catch (e: any) {
      console.error("[SystemController] runOptimize failed:", e);
      return errorResponse(res, e.message || "Database optimization failed");
    }
  }
}

