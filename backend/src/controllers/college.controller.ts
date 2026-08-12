import { Request, Response } from "express";
import { CollegeService } from "../services/college.service";
import { successResponse, errorResponse } from "../utils/response.util";

export class CollegeController {
  static async getColleges(req: Request, res: Response) {
    try {
      const colleges = await CollegeService.getColleges();
      return successResponse(res, colleges, "Colleges retrieved successfully");
    } catch (e: any) {
      return errorResponse(
        res, 
        e.message || "Failed to retrieve colleges", 
        null, 
        e.statusCode || 500
      );
    }
  }

  static async searchColleges(req: Request, res: Response) {
    try {
      const q = String(req.query.q || '').trim();
      if (!q) return successResponse(res, [], "No query provided");
      const colleges = await CollegeService.searchColleges(q);
      return successResponse(res, colleges, "Search results");
    } catch (e: any) {
      return errorResponse(
        res, 
        e.message || "Failed to search colleges", 
        null, 
        e.statusCode || 500
      );
    }
  }

  static async createCollege(req: Request, res: Response) {
    try {
      const college = await CollegeService.createCollege(req.body);
      return successResponse(res, college, "College created successfully", 201);
    } catch (e: any) {
      return errorResponse(
        res, 
        e.message || "Failed to create college", 
        null, 
        e.statusCode || 400
      );
    }
  }

  static async updateCollege(req: Request, res: Response) {
    try {
      const college = await CollegeService.updateCollege(req.params.id as string, req.body);
      if (college) {
        return successResponse(res, college, "College updated successfully");
      } else {
        return errorResponse(res, "College not found", null, 404);
      }
    } catch (e: any) {
      return errorResponse(
        res, 
        e.message || "Failed to update college", 
        null, 
        e.statusCode || 400
      );
    }
  }

  /** DELETE with protection — freezes if references exist, soft-deletes otherwise */
  static async deleteCollege(req: Request, res: Response) {
    try {
      const performedBy = (req as any).user?.adminId || (req as any).user?.id || 'admin';
      const result = await CollegeService.deleteOrFreezeCollege(req.params.id as string, performedBy);
      return successResponse(res, result, result.message);
    } catch (e: any) {
      return errorResponse(
        res, 
        e.message || "Failed to delete college", 
        null, 
        e.statusCode || 500
      );
    }
  }
}