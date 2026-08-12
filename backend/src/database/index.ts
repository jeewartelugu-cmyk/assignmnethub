import path from "path";
import fs from "fs-extra";
import { User } from "../../../shared/types";

const DB_PATH = path.join(process.cwd(), "database", "db.json");

export let db = {
  orders: [] as any[],
  colleges: [
    { 
      id: '1', 
      name: 'SRM University AP', 
      shortName: 'SRMAP',
      adminName: 'Admin', 
      adminEmail: 'admin@srmap.edu.in', 
      status: 'active', 
      addedDate: '2024-01-01',
      isApproved: true,
      isFrozen: false
    },
    { 
      id: '2', 
      name: 'VIT University', 
      shortName: 'VIT',
      adminName: 'Admin', 
      adminEmail: 'admin@vit.edu.in', 
      status: 'active', 
      addedDate: '2024-01-01',
      isApproved: true,
      isFrozen: false
    }
  ],
  applications: [] as any[],
  salaries: [] as any[],
  users: [
    {
      id: 'main-head',
      adminId: 'HEAD01',
      name: 'Anantapuramu Mohammad Rehan',
      email: 'mhdrihan2007@gmail.com',
      role: 'DBA',
      password: 'Rehan@2007',
      phone: '0000000000',
      accountStatus: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      permissions: {
        canViewOrders: true,
        canUpdateStatus: true,
        canViewPayments: true,
        canManageColleges: true,
        canManageSettings: true,
        canViewAnalytics: true
      }
    }
  ] as User[],
  support_tickets: [] as any[],
  ticket_messages: [] as any[],
  notifications: [] as any[],
  settings: {
    general: {
      websiteName: "AssignServiceHub",
      supportEmail: "support@assignservicehub.com",
      supportPhone: "+91 0000000000",
      maintenanceMode: false,
      allowNewOrders: true,
      allowApplications: true,
      collegeApprovalNotification: true,
    },
    design: {
      colors: {
        primary: '#2563eb',
        background: '#f8fafc',
        sidebar: '#0f172a'
      }
    },
    security: {
      twoFactor: false,
      sessionTimeoutMinutes: 30,
      lockAccountAfterFailedAttempts: 5,
      auditLoggingEnabled: true,
      forcePasswordChangeOnFirstLogin: false,
      defaultAdminPassword: 'password',
      forcePasswordResetAll: false,
      otp: {
        mode: 'EMAIL',
        length: 6,
        expiryMinutes: 10,
        maxAttempts: 3,
        resendCooldownSeconds: 60,
        registrationEnabled: true,
        forgotPasswordEnabled: true
      }
    },
    pricingEngine: {
      services: [
        { id: '1', name: 'Assignment Soft Copy', priceType: 'PER_PAGE', price: 10, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: false, materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
        { id: '2', name: 'Assignment Hard Copy', priceType: 'PER_PAGE', price: 10, isActive: true, paperPricingEnabled: true, paperPricePerPage: 2, materialCostEnabled: false, materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
        { id: '3', name: 'Record Writing', priceType: 'PER_PAGE', price: 15, isActive: true, paperPricingEnabled: true, paperPricePerPage: 1, materialCostEnabled: true, materialCost: 120, urgencyChargeEnabled: true, urgencyCharge: 200 },
        { id: '4', name: 'Notes Writing', priceType: 'PER_PAGE', price: 12, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: true, materialCost: 80, urgencyChargeEnabled: true, urgencyCharge: 120 },
        { id: '5', name: 'Research Paper', priceType: 'FIXED', price: 500, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: false, materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
        { id: '6', name: 'Project', priceType: 'FIXED', price: 1000, isActive: true, paperPricingEnabled: false, paperPricePerPage: 0, materialCostEnabled: false, materialCost: 0, urgencyChargeEnabled: true, urgencyCharge: 150 },
      ],
      updatedAt: Date.now(),
    }
  } as any,
  auditLogs: [] as any[],
  maintenance_logs: [] as any[],
  coupons: [] as any[],
  campaigns: [] as any[],
  claimedCoupons: [] as any[],
  writer_payments: [] as any[],
  writer_payment_details: [] as any[]
};

const isObject = (item: any) => item && typeof item === 'object' && !Array.isArray(item);
const deepMerge = (target: any, source: any) => {
  for (const key in source) {
    if (isObject(source[key])) {
      if (!target[key] || !isObject(target[key])) target[key] = {};
      deepMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
};

export const migrateUserAndOrderOwnership = async () => {
  let migrated = false;

  const userMapByAnyId = new Map<string, any>();
  if (db.users && Array.isArray(db.users)) {
    db.users.forEach(u => {
      const mongoId = u._id || u.id || Math.random().toString(36).substring(2, 11);
      const publicId = u.userId || u.adminId || mongoId;
      
      if (u._id !== mongoId || u.id !== mongoId || u.userId !== publicId) {
        u._id = mongoId;
        u.id = mongoId;
        u.userId = publicId;
        migrated = true;
      }

      userMapByAnyId.set(String(mongoId).toLowerCase(), u);
      userMapByAnyId.set(String(publicId).toLowerCase(), u);
      if (u.adminId) userMapByAnyId.set(String(u.adminId).toLowerCase(), u);
      if (u.email) userMapByAnyId.set(String(u.email).trim().toLowerCase(), u);
      if (u.phone) userMapByAnyId.set(String(u.phone).trim().toLowerCase(), u);
      if (u.mobile) userMapByAnyId.set(String(u.mobile).trim().toLowerCase(), u);
    });
  }

  if (db.orders && Array.isArray(db.orders)) {
    db.orders.forEach(o => {
      let matchedUser = null;
      if (o.userId) matchedUser = userMapByAnyId.get(String(o.userId).toLowerCase());
      if (!matchedUser && o.userEmail) matchedUser = userMapByAnyId.get(String(o.userEmail).trim().toLowerCase());

      if (matchedUser) {
        if (o.userId !== matchedUser._id) {
          o.userId = matchedUser._id;
          migrated = true;
        }
      }
    });
  }

  if (migrated) {
    await saveDB();
    console.log("Database migrated: User and Order ownership IDs successfully synchronized.");
  }
};

export const loadDB = async () => {
  if (await fs.pathExists(DB_PATH)) {
    try {
      const data = await fs.readJson(DB_PATH);
      deepMerge(db, data);
      console.log("Database Loaded Successfully");
      console.log("Pricing Loaded Successfully");
      console.log("Settings Loaded Successfully");
      
      await migrateUserAndOrderOwnership();
      
      console.log("Database loaded from disk");
    } catch (e) {
      console.error("Failed to load database", e);
    }
  }
};

export const saveDB = async () => {
  try {
    const timestamp = new Date().toISOString();
    
    // Deep clone before write to ensure stability
    const dataToWrite = JSON.parse(JSON.stringify(db));
    
    await fs.writeJson(DB_PATH, dataToWrite, { spaces: 2 });
    
    console.log("Pricing Saved Successfully");
    console.log("Database Saved Successfully");
    
    // Verify file exists and has size
    const stats = await fs.stat(DB_PATH);
    console.log(`[${timestamp}] [DATABASE] Save Operation Completed - File Size: ${stats.size} bytes`);
  } catch (e) {
    console.error(`[${new Date().toISOString()}] [DATABASE] Save Operation Failed:`, e);
    throw e; // Rethrow to allow repository to catch/handle
  }
};
