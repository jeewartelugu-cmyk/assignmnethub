import { Request, Response } from "express";
import { SalaryService } from "../services/salary.service";
import { UserRole } from "../../../shared/types";
import { successResponse, errorResponse } from "../utils/response.util";

export class SalaryController {
  static async getWriterSalary(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.WRITER) return errorResponse(res, "Forbidden", null, 403);
      const salaries = await SalaryService.getWriterSalaries(user.id);
      return successResponse(res, salaries, "Salaries retrieved successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to retrieve salaries");
    }
  }

  static async getWriterPaymentDetails(req: Request, res: Response) {
    try {
      console.log("[SalaryController] getWriterPaymentDetails - Headers:", req.headers);
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.DBA && user.role !== UserRole.WRITER) {
        return errorResponse(res, "Forbidden", null, 403);
      }
      
      let targetWriterId = user.id;
      if (user.role === UserRole.DBA) {
        const queryWriterId = req.query.writerId as string;
        if (queryWriterId) {
          targetWriterId = queryWriterId;
        }
      }
      
      const details = await SalaryService.getWriterPaymentDetails(targetWriterId);
      return successResponse(res, details || {}, "Payment details retrieved successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to retrieve payment details");
    }
  }

  static async updateWriterPaymentDetails(req: Request, res: Response) {
    try {
      console.log("[SalaryController] updateWriterPaymentDetails - Headers:", req.headers);
      console.log("[SalaryController] updateWriterPaymentDetails - Body:", req.body);
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.DBA && user.role !== UserRole.WRITER) {
        return errorResponse(res, "Forbidden", null, 403);
      }
      
      let targetWriterId = user.id;
      if (user.role === UserRole.DBA) {
        const bodyWriterId = req.body.writerId || req.body.writerUserId || req.body.userId;
        if (bodyWriterId) {
          targetWriterId = bodyWriterId;
        }
      }
      
      const details = await SalaryService.updateWriterPaymentDetails(targetWriterId, req.body);
      return successResponse(res, details, "Payment details updated successfully");
    } catch (e: any) {
      console.error("[SalaryController] Failed to update payment details:", e);
      return errorResponse(res, e.message || "Failed to update payment details", e.errors || null);
    }
  }

  static async deleteWriterPaymentDetails(req: Request, res: Response) {
    try {
      console.log("[SalaryController] deleteWriterPaymentDetails - Headers:", req.headers);
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.DBA) {
        return errorResponse(res, "Forbidden", null, 403);
      }
      
      const writerId = req.params.writerId || req.query.writerId as string || req.body.writerId;
      if (!writerId) {
        return errorResponse(res, "writerId is required", null, 400);
      }
      
      await SalaryService.deleteWriterPaymentDetails(writerId);
      return successResponse(res, null, "Payment details deleted successfully");
    } catch (e: any) {
      console.error("[SalaryController] Failed to delete payment details:", e);
      return errorResponse(res, e.message || "Failed to delete payment details");
    }
  }

  static async getWriterSalaryLogs(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.WRITER) return errorResponse(res, "Forbidden", null, 403);
      const logs = await SalaryService.getWriterSalaryLogs(user.id);
      return successResponse(res, logs, "Salary logs retrieved successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to retrieve salary logs");
    }
  }

  static async getAllSalaries(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.DBA) return errorResponse(res, "Forbidden", null, 403);
      
      const isSuperAdmin = (user as any).adminId === 'HEAD01' || !user.collegeId;
      const salaries = await SalaryService.getAllSalaries();
      
      const data = isSuperAdmin ? salaries : salaries.filter((s: any) => s.collegeId === user.collegeId);
      return successResponse(res, data, "All salaries retrieved successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to retrieve salaries");
    }
  }

  static async getAllPaymentDetails(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.DBA) return errorResponse(res, "Forbidden", null, 403);
      
      const isSuperAdmin = (user as any).adminId === 'HEAD01' || !user.collegeId;
      const details = await SalaryService.getAllPaymentDetails();
      
      const data = isSuperAdmin ? details : details.filter((d: any) => d.collegeId === user.collegeId);
      return successResponse(res, data, "All payment details retrieved successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to retrieve payment details");
    }
  }

  static async processPayment(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return errorResponse(res, "Unauthorized", null, 401);
      if (user.role !== UserRole.DBA) return errorResponse(res, "Forbidden", null, 403);
      const paymentId = req.params.paymentId as string;
      const payment = await SalaryService.processPayment(paymentId, { ...req.body, paidBy: user.name });
      if (!payment) return errorResponse(res, "Payment record not found", null, 404);
      return successResponse(res, payment, "Payment processed successfully");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to process payment");
    }
  }
}
