import mongoose from "mongoose";
import path from "path";
import fs from "fs-extra";
import { UPLOAD_CONFIG } from "../config";
import { OrderModel } from "../models/order.model";
import { NotificationModel } from "../models/notification.model";
import { SupportTicketModel } from "../models/support.model";
import { ApplicationModel } from "../models/application.model";
import { CampaignModel, ClaimedCouponModel } from "../models/campaign.model";
import { SettingsModel } from "../models/settings.model";
import { UserModel } from "../models/user.model";
import { CollegeModel } from "../models/college.model";
import { SalaryModel, AuditLogModel, MaintenanceLogModel } from "../models/system.model";
import { ArchivedOrderModel, ArchivedChatModel, ArchivedNotificationModel, ArchivedSupportTicketModel, ArchivedActivityLogModel } from "../models/archive.model";
import { deleteFileByUrl } from "../utils/file.util";
import { IdGenerator } from "../utils/id.util";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class CleanupService {
  // Get retention settings or fall back to defaults
  static async getRetentionSettings() {
    try {
      const settings = await (SettingsModel as any).findOne({ key: 'global_settings' }).lean();
      return settings?.dataRetention || {
        completedOrders: 365,
        chats: 90,
        supportTickets: 180,
        notifications: 30,
        salaryLogs: 365,
        writerPayments: "NEVER",
        activityLogs: 365,
        auditLogs: "NEVER",
        coupons: 30,
        announcements: 30,
        otpRecords: 1, // 24 hours
        sessions: 30,
        temporaryUploads: 7,
        rejectedApplications: 180,
        inactiveDrafts: 30
      };
    } catch (e) {
      console.error("[CleanupService] Error loading retention settings:", e);
      return {};
    }
  }

  // Get statistics for the DBA Dashboard
  static async getStats() {
    const stats: any = {
      dbSize: 0,
      storageUsed: 0,
      totalDocuments: 0,
      archivedDocuments: 0,
      deletedDocuments: 0,
      nextCleanupTime: Date.now() + 12 * 60 * 60 * 1000, // Estimate 12 hours from now
      collections: {}
    };

    try {
      const db = mongoose.connection.db;
      if (db) {
        const dbStats = await db.command({ dbStats: 1 });
        stats.dbSize = dbStats.dataSize || dbStats.storageSize || 0;
      }
    } catch (e) {
      console.warn("[CleanupService] Failed to run dbStats command:", e);
    }

    try {
      const uploadsDir = UPLOAD_CONFIG.DIR;
      if (await fs.pathExists(uploadsDir)) {
        const files = await fs.readdir(uploadsDir);
        let totalSize = 0;
        for (const file of files) {
          const filePath = path.join(uploadsDir, file);
          const stat = await fs.stat(filePath);
          totalSize += stat.size;
        }
        stats.storageUsed = totalSize;
      }
    } catch (e) {
      console.warn("[CleanupService] Failed to calculate storage directory size:", e);
    }

    const collectionsToCount = [
      { name: "orders", model: OrderModel },
      { name: "archived_orders", model: ArchivedOrderModel },
      { name: "archived_chats", model: ArchivedChatModel },
      { name: "archived_notifications", model: ArchivedNotificationModel },
      { name: "archived_support_tickets", model: ArchivedSupportTicketModel },
      { name: "archived_activity_logs", model: ArchivedActivityLogModel },
      { name: "notifications", model: NotificationModel },
      { name: "support_tickets", model: SupportTicketModel },
      { name: "applications", model: ApplicationModel },
      { name: "campaigns", model: CampaignModel },
      { name: "claimed_coupons", model: ClaimedCouponModel },
      { name: "salaries", model: SalaryModel },
      { name: "audit_logs", model: AuditLogModel },
      { name: "maintenance_logs", model: MaintenanceLogModel },
    ];

    for (const col of collectionsToCount) {
      if (col.model) {
        try {
          const count = await (col.model as any).countDocuments({});
          stats.collections[col.name] = { count };
          stats.totalDocuments += count;
          if (col.name.startsWith("archived_")) {
            stats.archivedDocuments += count;
          }
        } catch (e) {
          console.error(`[CleanupService] Failed to count collection ${col.name}:`, e);
        }
      }
    }

    try {
      const logs = await (MaintenanceLogModel as any).find({}).lean();
      stats.deletedDocuments = logs.reduce((sum: number, log: any) => sum + (log.recordsRemoved || 0), 0);
    } catch (e) {}

    return stats;
  }

  // Optimize database / compact collections
  static async optimizeDatabase() {
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database not connected");
    const result: string[] = [];

    const collections = [
      "orders", "archived_orders", "archived_chats", 
      "notifications", "support_tickets", "applications"
    ];

    for (const col of collections) {
      try {
        await db.command({ compact: col });
        result.push(`Compacted: ${col}`);
      } catch (e: any) {
        result.push(`Compacted: ${col} (command not supported or requires admin privilege)`);
      }
    }

    return result;
  }

  // Run the full automatic cleanup job
  static async runAutomaticCleanup(triggeredBy = "SYSTEM") {
    const startTime = Date.now();
    const rules = await this.getRetentionSettings();
    const affectedCollections: string[] = [];
    let archivedCount = 0;
    let deletedCount = 0;

    console.log(`[CleanupService] Starting data lifecycle cleanup triggered by ${triggeredBy}...`);

    // 1. Move expired completed orders to archive
    if (rules.completedOrders !== "NEVER") {
      const threshold = rules.completedOrders * DAY_IN_MS;
      const cutoff = Date.now() - threshold;
      
      // Batch processing orders to avoid blocking
      const expiredOrders = await (OrderModel as any).find({
        status: { $in: ["COMPLETED", "DELIVERED", "CANCELLED"] },
        // Verify payment is paid and salary paid to prevent data loss
        paymentStatus: "PAID",
        salaryStatus: "PAID",
        updatedAt: { $lt: cutoff }
      }).limit(100).lean();

      if (expiredOrders.length > 0) {
        affectedCollections.push("orders", "archived_orders");
        for (const order of expiredOrders) {
          // Check if already in archive
          const alreadyArchived = await (ArchivedOrderModel as any).findOne({ id: order.id });
          if (!alreadyArchived) {
            await (ArchivedOrderModel as any).create(order);
            archivedCount++;
          }
          await (OrderModel as any).deleteOne({ id: order.id });
          deletedCount++;
        }
      }
    }

    // 2. Permanently delete archived orders older than twice the threshold
    if (rules.completedOrders !== "NEVER") {
      const deleteThreshold = rules.completedOrders * 2 * DAY_IN_MS;
      const deleteCutoff = Date.now() - deleteThreshold;

      const archivedToDelete = await (ArchivedOrderModel as any).find({
        updatedAt: { $lt: deleteCutoff }
      }).limit(100).lean();

      if (archivedToDelete.length > 0) {
        affectedCollections.push("archived_orders");
        for (const order of archivedToDelete) {
          // Delete related files
          const files = [
            ...(order.files || []),
            ...(order.workingFiles || []),
            ...(order.completedFiles || []),
            order.paymentProof
          ].filter(Boolean);

          for (const f of files) {
            await deleteFileByUrl(f);
          }

          await (ArchivedOrderModel as any).deleteOne({ id: order.id });
          deletedCount++;
        }
      }
    }

    // 3. Archive old chats
    if (rules.chats !== "NEVER") {
      const chatThreshold = rules.chats * DAY_IN_MS;
      const chatCutoff = Date.now() - chatThreshold;

      // Extract and archive chats from completed/cancelled orders
      const ordersWithChats = await (OrderModel as any).find({
        status: { $in: ["COMPLETED", "DELIVERED", "CANCELLED"] },
        "messages.timestamp": { $lt: chatCutoff }
      }).limit(50);

      if (ordersWithChats.length > 0) {
        affectedCollections.push("archived_chats");
        for (const order of ordersWithChats) {
          const oldMsgs = (order.messages || []).filter((m: any) => m.timestamp < chatCutoff);
          const keepMsgs = (order.messages || []).filter((m: any) => m.timestamp >= chatCutoff);
          
          if (oldMsgs.length > 0) {
            await (ArchivedChatModel as any).create({
              id: IdGenerator.generate(),
              orderId: order.id,
              messages: oldMsgs
            });
            order.messages = keepMsgs;
            await order.save();
            archivedCount += oldMsgs.length;
          }
        }
      }

      // Archive global staff chats from System Settings
      const settings = await (SettingsModel as any).findOne({ key: 'global_settings' });
      if (settings?.chat?.messages) {
        const oldGlobal = settings.chat.messages.filter((m: any) => m.timestamp < chatCutoff);
        const keepGlobal = settings.chat.messages.filter((m: any) => m.timestamp >= chatCutoff);
        if (oldGlobal.length > 0) {
          await (ArchivedChatModel as any).create({
            id: IdGenerator.generate(),
            orderId: "global_staff_chat",
            messages: oldGlobal
          });
          settings.chat.messages = keepGlobal;
          await settings.save();
          archivedCount += oldGlobal.length;
        }
      }
    }

    // 4. Archive & Delete notifications
    if (rules.notifications !== "NEVER") {
      const cutoff = Date.now() - (rules.notifications * DAY_IN_MS);
      const expiredNotifs = await (NotificationModel as any).find({
        createdAt: { $lt: cutoff }
      }).limit(200).lean();

      if (expiredNotifs.length > 0) {
        affectedCollections.push("notifications", "archived_notifications");
        for (const n of expiredNotifs) {
          await (ArchivedNotificationModel as any).create(n);
          await (NotificationModel as any).deleteOne({ id: n.id });
          deletedCount++;
        }
      }
    }

    // 5. Delete expired sessions & unsetting expired OTPs on users
    const expiredOtpUsers = await (UserModel as any).find({
      otpExpiry: { $lt: Date.now() }
    }).limit(100);

    if (expiredOtpUsers.length > 0) {
      affectedCollections.push("users");
      for (const u of expiredOtpUsers) {
        u.otp = undefined;
        u.otpExpiry = undefined;
        await u.save();
      }
    }

    // 6. Delete expired coupons (campaigns) after 30 days
    if (rules.coupons) {
      const couponCutoff = Date.now() - (rules.coupons * DAY_IN_MS);
      const expiredCampaigns = await (CampaignModel as any).find({
        expiryDate: { $lt: couponCutoff }
      }).limit(50).lean();

      if (expiredCampaigns.length > 0) {
        affectedCollections.push("campaigns");
        for (const c of expiredCampaigns) {
          await (CampaignModel as any).deleteOne({ id: c.id });
          deletedCount++;
        }
      }
    }

    // 7. Delete expired announcements after 30 days
    if (rules.announcements) {
      const annCutoff = Date.now() - (rules.announcements * DAY_IN_MS);
      const settings = await (SettingsModel as any).findOne({ key: 'global_settings' });
      if (settings?.announcements) {
        const beforeLen = settings.announcements.length;
        settings.announcements = settings.announcements.filter((a: any) => !a.expiryDate || a.expiryDate >= annCutoff);
        const removed = beforeLen - settings.announcements.length;
        if (removed > 0) {
          await settings.save();
          deletedCount += removed;
          affectedCollections.push("settings");
        }
      }
    }

    // 8. Delete inactive draft orders
    if (rules.inactiveDrafts) {
      const draftCutoff = Date.now() - (rules.inactiveDrafts * DAY_IN_MS);
      const expiredDrafts = await (OrderModel as any).find({
        status: "DRAFT",
        updatedAt: { $lt: draftCutoff }
      }).limit(100).lean();

      if (expiredDrafts.length > 0) {
        affectedCollections.push("orders");
        for (const d of expiredDrafts) {
          await (OrderModel as any).deleteOne({ id: d.id });
          deletedCount++;
        }
      }
    }

    // 9. Move support tickets to archive
    if (rules.supportTickets) {
      const ticketCutoff = Date.now() - (rules.supportTickets * DAY_IN_MS);
      const expiredTickets = await (SupportTicketModel as any).find({
        status: { $in: ["CLOSED", "RESOLVED"] },
        updatedAt: { $lt: ticketCutoff }
      }).limit(100).lean();

      if (expiredTickets.length > 0) {
        affectedCollections.push("support_tickets", "archived_support_tickets");
        for (const t of expiredTickets) {
          await (ArchivedSupportTicketModel as any).create(t);
          await (SupportTicketModel as any).deleteOne({ id: t.id });
          deletedCount++;
        }
      }
    }

    // 10. Delete rejected writer applications
    if (rules.rejectedApplications) {
      const appCutoff = Date.now() - (rules.rejectedApplications * DAY_IN_MS);
      const expiredApps = await (ApplicationModel as any).find({
        status: "REJECTED",
        updatedAt: { $lt: appCutoff }
      }).limit(100).lean();

      if (expiredApps.length > 0) {
        affectedCollections.push("applications");
        for (const app of expiredApps) {
          if (app.handwritingSampleUrl) await deleteFileByUrl(app.handwritingSampleUrl);
          if (app.resumeUrl) await deleteFileByUrl(app.resumeUrl);
          await (ApplicationModel as any).deleteOne({ id: app.id });
          deletedCount++;
        }
      }
    }

    // 11. Storage Cleanup (delete orphan files older than 7 days)
    if (rules.temporaryUploads) {
      const fileCount = await this.cleanupOrphanFiles(rules.temporaryUploads);
      deletedCount += fileCount;
      if (fileCount > 0) affectedCollections.push("storage");
    }

    const executionTime = Date.now() - startTime;

    // Log the maintenance operation
    await (MaintenanceLogModel as any).create({
      id: IdGenerator.generate(),
      operation: `Data Lifecycle Cleanup: Archived ${archivedCount} records, Deleted ${deletedCount} records.`,
      recordsRemoved: deletedCount,
      timestamp: Date.now(),
      performedBy: triggeredBy
    });

    console.log(`[CleanupService] Data lifecycle cleanup completed in ${executionTime}ms. Affected collections: ${affectedCollections.join(", ")}`);
    return {
      success: true,
      archivedCount,
      deletedCount,
      affectedCollections,
      executionTime
    };
  }

  // Delete orphaned files that are older than retention period (days)
  static async cleanupOrphanFiles(days = 7) {
    try {
      const uploadsDir = UPLOAD_CONFIG.DIR;
      if (!await fs.pathExists(uploadsDir)) return 0;

      const threshold = days * DAY_IN_MS;
      const cutoff = Date.now() - threshold;
      const filesOnDisk = await fs.readdir(uploadsDir);
      
      if (filesOnDisk.length === 0) return 0;

      // Scan all active/referenced files in DB
      const activeUrls = new Set<string>();

      // Orders
      const orders = await (OrderModel as any).find({}, "files workingFiles completedFiles paymentProof").lean();
      for (const o of orders) {
        if (o.paymentProof) activeUrls.add(o.paymentProof);
        if (o.files) o.files.forEach((f: string) => activeUrls.add(f));
        if (o.workingFiles) o.workingFiles.forEach((f: string) => activeUrls.add(f));
        if (o.completedFiles) o.completedFiles.forEach((f: string) => activeUrls.add(f));
      }

      // Archived Orders
      const archivedOrders = await (ArchivedOrderModel as any).find({}, "files workingFiles completedFiles paymentProof").lean();
      for (const o of archivedOrders) {
        if (o.paymentProof) activeUrls.add(o.paymentProof);
        if (o.files) o.files.forEach((f: string) => activeUrls.add(f));
        if (o.workingFiles) o.workingFiles.forEach((f: string) => activeUrls.add(f));
        if (o.completedFiles) o.completedFiles.forEach((f: string) => activeUrls.add(f));
      }

      // Users
      const users = await (UserModel as any).find({}, "profileImage qrCodeUrl").lean();
      for (const u of users) {
        if (u.profileImage) activeUrls.add(u.profileImage);
        if (u.qrCodeUrl) activeUrls.add(u.qrCodeUrl);
      }

      // Applications
      const apps = await (ApplicationModel as any).find({}, "handwritingSampleUrl resumeUrl").lean();
      for (const a of apps) {
        if (a.handwritingSampleUrl) activeUrls.add(a.handwritingSampleUrl);
        if (a.resumeUrl) activeUrls.add(a.resumeUrl);
      }

      // Colleges
      const colleges = await (CollegeModel as any).find({}, "logoUrl").lean();
      for (const c of colleges) {
        if (c.logoUrl) activeUrls.add(c.logoUrl);
      }

      let deletedCount = 0;
      const uploadRoute = UPLOAD_CONFIG.ROUTE_PATH || "/uploads";

      // Scan directory and check orphans
      for (const file of filesOnDisk) {
        const filePath = path.join(uploadsDir, file);
        const stat = await fs.stat(filePath);
        
        if (stat.mtimeMs < cutoff) {
          const publicUrl = `${uploadRoute}/${file}`;
          if (!activeUrls.has(publicUrl)) {
            await fs.remove(filePath);
            deletedCount++;
          }
        }
      }

      return deletedCount;
    } catch (e) {
      console.error("[CleanupService] Error scanning for orphaned files:", e);
      return 0;
    }
  }
}
