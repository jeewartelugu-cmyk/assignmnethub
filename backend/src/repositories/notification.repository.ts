import mongoose from "mongoose";
import { NotificationModel } from "../models/notification.model";

export class NotificationRepository {
  static async getAll() {
    try {
      return await (NotificationModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[NotificationRepository] MongoDB Error in getAll:", e);
      throw e;
    }
  }

  static async getNotificationsForUser(userId: string) {
    try {
      return await (NotificationModel as any).find({
        $or: [
          { targetUserId: userId },
          { isGlobal: true }
        ]
      }).sort({ timestamp: -1 }).lean();
    } catch (e: any) {
      console.error("[NotificationRepository] MongoDB Error in getNotificationsForUser:", e);
      throw e;
    }
  }

  static async create(notification: any) {
    try {
      const doc = await (NotificationModel as any).create(notification);
      if (!doc) throw new Error("[NotificationRepository] Failed to create notification document in MongoDB");
      return doc.toObject ? doc.toObject() : doc;
    } catch (e: any) {
      console.error("[NotificationRepository] MongoDB Error in create:", e);
      throw e;
    }
  }

  static async markAsRead(id: string) {
    try {
      const updated = await (NotificationModel as any).findOneAndUpdate({ id }, { $set: { isRead: true } }, { returnDocument: 'after' }).lean();
      if (!updated) throw new Error(`[NotificationRepository] Notification not found with ID ${id}`);
      return updated;
    } catch (e: any) {
      console.error("[NotificationRepository] MongoDB Error in markAsRead:", e);
      throw e;
    }
  }

  static async markAllAsReadForUser(userId: string) {
    try {
      const result = await (NotificationModel as any).updateMany(
        { $or: [{ targetUserId: userId }, { isGlobal: true }], isRead: false },
        { $set: { isRead: true } }
      );
      if (!result.acknowledged) throw new Error("[NotificationRepository] markAllAsReadForUser update was not acknowledged by MongoDB");
      return result.modifiedCount > 0;
    } catch (e: any) {
      console.error("[NotificationRepository] MongoDB Error in markAllAsReadForUser:", e);
      throw e;
    }
  }

  static async removeOlderThan(days: number) {
    const now = Date.now();
    const DAY_IN_MS = 24 * 60 * 60 * 1000;
    const thresholdTime = now - days * DAY_IN_MS;
    try {
      const res = await (NotificationModel as any).deleteMany({ timestamp: { $lt: thresholdTime } });
      if (!res.acknowledged) throw new Error("[NotificationRepository] removeOlderThan delete was not acknowledged by MongoDB");
      return res.deletedCount || 0;
    } catch (e: any) {
      console.error("[NotificationRepository] MongoDB Error in removeOlderThan:", e);
      throw e;
    }
  }
}
