import { NotificationRepository } from "../repositories/notification.repository";
import { IdGenerator } from "../utils/id.util";
import { SocketManager } from "../socket/socket.manager";

export class NotificationService {
  static async getNotifications() {
    return NotificationRepository.getAll();
  }

  static async getNotificationsForUser(userId: string) {
    return NotificationRepository.getNotificationsForUser(userId);
  }

  static async createNotification(notificationData: any) {
    const notification = await NotificationRepository.create({
      id: IdGenerator.generate(),
      isRead: false,
      timestamp: Date.now(),
      ...notificationData,
    });

    // Real-time: push notification to the target user immediately
    try {
      const targetId = notificationData.targetUserId;
      if (targetId) {
        SocketManager.emitToUser(targetId, 'notification:new', notification);
      } else if (notificationData.isGlobal) {
        SocketManager.emitGlobal('notification:new', notification);
      }
    } catch (e) {
      console.error('[Socket] Failed to emit notification:new:', e);
    }

    return notification;
  }

  static async markAsRead(id: string) {
    return NotificationRepository.markAsRead(id);
  }

  static async markAllAsReadForUser(userId: string) {
    return NotificationRepository.markAllAsReadForUser(userId);
  }
}
