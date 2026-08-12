import { Request, Response } from "express";
import { NotificationService } from "../services/notification.service";
import { successResponse, errorResponse } from "../utils/response.util";

export class NotificationController {
  static async getNotifications(req: Request, res: Response) {
    try {
      const authUser = (req as any).user;
      if (!authUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const notifications = await NotificationService.getNotificationsForUser(authUser.userId || authUser.id);
      return successResponse(res, notifications || [], "Notifications retrieved successfully");
    } catch (e: any) {
      console.error("[NotificationController] Failed to retrieve notifications:", e);
      return successResponse(res, [], "Failed to retrieve notifications, returning empty list", 200);
    }
  }

  static async createNotification(req: Request, res: Response) {
    try {
      const notification = await NotificationService.createNotification(req.body);
      return successResponse(res, notification, "Notification created successfully", 201);
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to create notification");
    }
  }

  static async markAsRead(req: Request, res: Response) {
    try {
      const notification = await NotificationService.markAsRead(req.params.id as string);
      if (notification) {
        return successResponse(res, notification, "Notification marked as read");
      } else {
        return errorResponse(res, "Notification not found", null, 404);
      }
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to mark notification as read");
    }
  }

  static async readAll(req: Request, res: Response) {
    try {
      const success = await NotificationService.markAllAsReadForUser(req.params.userId as string);
      return successResponse(res, { success }, "Notifications marked as read");
    } catch (e: any) {
      return errorResponse(res, e.message || "Failed to mark notifications as read");
    }
  }
}
