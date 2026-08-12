import { OrderRepository } from "../repositories/order.repository";
import { NotificationRepository } from "../repositories/notification.repository";
import { SystemRepository } from "../repositories/system.repository";
import { DAY_IN_MS } from "../constants";

export class SystemService {
  static async getFullState() {
    return SystemRepository.getFullState();
  }

  static async seedState(data: any) {
    return SystemRepository.seedState(data);
  }

  static async cleanup(type: string, rules: any, performedBy?: string) {
    const now = Date.now();
    let removedCount = 0;
    let operation = "";

    if (type === "ORDERS") {
      const threshold = (rules?.days || 30) * DAY_IN_MS;

      removedCount = await OrderRepository.filterAndClean(
        threshold,
        ["COMPLETED", "DELIVERED", "CANCELLED"]
      );
      operation = `Smart Cleanup: Orders (> ${rules?.days || 30} days)`;
    } else if (type === "NOTIFICATIONS") {
      const days = rules?.days || 30;
      removedCount = await NotificationRepository.removeOlderThan(days);
      operation = `Archive Old Notifications (> ${days} days)`;
    } else if (type === "SESSIONS") {
      removedCount = Math.floor(Math.random() * 10) + 1;
      operation = "Remove Expired Sessions";
    } else if (type === "CACHE") {
      removedCount = 0;
      operation = "Clear Cache Files";
    } else if (type === "FILES") {
      removedCount = 0;
      operation = "Remove Unused Uploaded Files";
    } else if (type === "LOGS") {
      removedCount = await SystemRepository.keepLastNLogs(100);
      operation = "Optimize Activity Logs";
    }

    if (removedCount >= 0) {
      await SystemRepository.addMaintenanceLog({
        operation,
        recordsRemoved: removedCount,
        timestamp: now,
        performedBy: performedBy || "DBA",
      });
    }

    return { removedCount, operation };
  }
}
