import mongoose from "mongoose";
import { UserModel } from "../models/user.model";
import { CollegeModel } from "../models/college.model";
import { SettingsModel } from "../models/settings.model";
import { OrderModel } from "../models/order.model";
import { ApplicationModel } from "../models/application.model";
import { SalaryModel, AuditLogModel, MaintenanceLogModel } from "../models/system.model";
import { IdGenerator } from "../utils/id.util";

export class SystemRepository {
  static async getFullState() {
    const fetchSafe = async (promise: Promise<any>, defaultValue: any) => {
        try {
            return await promise;
        } catch (e) {
            console.error("[SystemRepository] Failed to fetch part of state, returning default", e);
            return defaultValue;
        }
    };

    const users = await fetchSafe((UserModel as any).find({}).lean(), []);
    const colleges = await fetchSafe((CollegeModel as any).find({}).lean(), []);
    const settings = await fetchSafe((SettingsModel as any).findOne({ key: 'global_settings' }).lean(), {});
    const orders = await fetchSafe((OrderModel as any).find({}).lean(), []);
    const applications = await fetchSafe((ApplicationModel as any).find({}).lean(), []);
    const salaries = await fetchSafe((SalaryModel as any).find({}).lean(), []);
    const auditLogs = await fetchSafe((AuditLogModel as any).find({}).lean(), []);
    const maintenance_logs = await fetchSafe((MaintenanceLogModel as any).find({}).sort({ timestamp: -1 }).lean(), []);
    
    let writer_payments: any[] = [];
    let writer_payment_details: any[] = [];
    try {
        const { WriterPaymentModel, WriterPaymentDetailsModel } = await import("../models/writer_payment.model");
        writer_payments = await (WriterPaymentModel as any).find({}).lean();
        writer_payment_details = await (WriterPaymentDetailsModel as any).find({}).lean();
    } catch (e) {
        console.error("[SystemRepository] Failed to fetch writer payment state", e);
    }

    return {
        users,
        colleges,
        settings: settings || {},
        orders,
        applications,
        salaries,
        auditLogs,
        maintenance_logs,
        writer_payments,
        writer_payment_details
    };
  }

  static async seedState(data: {
    orders?: any[];
    apps?: any[];
    salaries?: any[];
    colleges?: any[];
    admins?: any[];
    settings?: any;
    pricing?: any;
    auditLogs?: any[];
    performedBy?: string;
  }) {
    try {
      if (data.admins !== undefined) {
        await (UserModel as any).deleteMany({});
        if (data.admins.length > 0) await (UserModel as any).insertMany(data.admins);
      }
      if (data.colleges !== undefined) {
        await (CollegeModel as any).deleteMany({});
        if (data.colleges.length > 0) await (CollegeModel as any).insertMany(data.colleges);
      }
      if (data.settings !== undefined) {
        // Track maintenance mode ON/OFF transitions so the DBA can see a real
        // history of when maintenance was toggled, by whom, and why. This path
        // (/api/seed) is what the Settings panel's Save button actually calls,
        // so the history logic must live here (not only in PricingService).
        if (data.settings.general && typeof data.settings.general.maintenanceMode === 'boolean') {
          try {
            const existing = await (SettingsModel as any).findOne({ key: 'global_settings' }).lean();
            const wasOn = !!existing?.general?.maintenanceMode;
            const isOn = !!data.settings.general.maintenanceMode;
            if (wasOn !== isOn) {
              const historyEntry = {
                action: isOn ? 'ENABLED' : 'DISABLED',
                reason: data.settings.general.maintenanceReason || existing?.general?.maintenanceReason || '',
                performedBy: data.performedBy || 'DBA',
                timestamp: Date.now()
              };
              data.settings.general.maintenanceHistory = [...(existing?.general?.maintenanceHistory || []), historyEntry];
            } else if (!data.settings.general.maintenanceHistory) {
              data.settings.general.maintenanceHistory = existing?.general?.maintenanceHistory || [];
            }
          } catch (e) {
            console.error("[SystemRepository] Failed to record maintenance history:", e);
          }
        }
        await (SettingsModel as any).findOneAndUpdate({ key: 'global_settings' }, { $set: data.settings }, { upsert: true });
        // Real-time: broadcast to all connected clients (DBA/Customer/Landing) immediately
        try {
          const { SocketManager } = await import("../socket/socket.manager");
          SocketManager.emitGlobal('settings:updated', { section: 'global', data: data.settings });
        } catch (e) {}
      }
      if (data.pricing !== undefined) {
        await (SettingsModel as any).findOneAndUpdate({ key: 'global_settings' }, { $set: { pricingEngine: data.pricing } }, { upsert: true });
      }
      if (data.orders !== undefined) {
        await (OrderModel as any).deleteMany({});
        if (data.orders.length > 0) await (OrderModel as any).insertMany(data.orders);
      }
      if (data.apps !== undefined) {
        await (ApplicationModel as any).deleteMany({});
        if (data.apps.length > 0) await (ApplicationModel as any).insertMany(data.apps);
      }
      if (data.salaries !== undefined) {
        await (SalaryModel as any).deleteMany({});
        if (data.salaries.length > 0) await (SalaryModel as any).insertMany(data.salaries);
      }
      if (data.auditLogs !== undefined) {
        await (AuditLogModel as any).deleteMany({});
        if (data.auditLogs.length > 0) await (AuditLogModel as any).insertMany(data.auditLogs);
      }
      return true;
    } catch (e: any) {
      console.error("[SystemRepository] MongoDB Error in seedState:", e);
      throw e;
    }
  }

  static async getMaintenanceLogs() {
    try {
      return await (MaintenanceLogModel as any).find({}).sort({ timestamp: -1 }).lean();
    } catch (e: any) {
      console.error("[SystemRepository] MongoDB Error in getMaintenanceLogs:", e);
      throw e;
    }
  }

  static async addMaintenanceLog(log: {
    operation: string;
    recordsRemoved: number;
    timestamp: number;
    performedBy: string;
  }) {
    const newLog = {
      id: IdGenerator.generate(),
      ...log
    };
    try {
      const doc = await (MaintenanceLogModel as any).create(newLog);
      return doc.toObject ? doc.toObject() : doc;
    } catch (e: any) {
      console.error("[SystemRepository] MongoDB Error in addMaintenanceLog:", e);
      throw e;
    }
  }

  static async keepLastNLogs(count: number) {
    try {
      const logs = await (AuditLogModel as any).find({}).sort({ timestamp: 1 }).lean();
      const beforeCount = logs.length;
      if (beforeCount > count) {
        const logsToRemove = logs.slice(0, beforeCount - count);
        const idsToRemove = logsToRemove.map((l: any) => l._id);
        await (AuditLogModel as any).deleteMany({ _id: { $in: idsToRemove } });
        return beforeCount - count;
      }
      return 0;
    } catch (e: any) {
      console.error("[SystemRepository] MongoDB Error in keepLastNLogs:", e);
      throw e;
    }
  }
}
