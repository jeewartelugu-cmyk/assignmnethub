import mongoose from "mongoose";
import dotenv from "dotenv";
import { UserModel } from "../models/user.model";
import { CollegeModel } from "../models/college.model";
import { SettingsModel } from "../models/settings.model";

dotenv.config({ override: true });

const MONGODB_URI = process.env.MONGODB_URI || process.env.DATABASE_URL || "";
const DB_NAME = process.env.DB_NAME || "AssignServiceHub";

export let isConnected = false;

export async function connectDB(): Promise<boolean> {
  if (!MONGODB_URI) {
    console.warn("⚠️ MONGODB_URI is not defined in environment variables. Command buffering disabled.");
    mongoose.set('bufferCommands', false);
    isConnected = false;
    return false;
  }

  try {
    console.log("Connecting to MongoDB Atlas...");
    await mongoose.connect(MONGODB_URI, {
      dbName: DB_NAME,
      serverSelectionTimeoutMS: 4000, // 4 second timeout so it doesn't hang
      connectTimeoutMS: 5000,
      socketTimeoutMS: 30000,
    });
    console.log(`✅ Successfully connected to MongoDB Atlas (Database: ${DB_NAME})`);
    
    // Once connected, we can ensure buffering is enabled (default)
    mongoose.set('bufferCommands', true);
    isConnected = true;

    // Seed initial data if collections are empty
    await seedInitialData();
    return true;
  } catch (error) {
    console.warn("⚠️ MongoDB connection failed.", (error as any)?.message || error);
    // Disable buffering so requests fail fast instead of hanging for 10s
    mongoose.set('bufferCommands', false);
    isConnected = false;
    return false;
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("⚠️ MongoDB disconnected.");
    isConnected = false;
  });

  mongoose.connection.on("error", (err) => {
    console.error("❌ MongoDB runtime error:", err);
    isConnected = false;
  });
}

async function seedInitialData() {
  try {
    if (mongoose.connection.readyState === 1) {
      console.log("🌱 Checking MongoDB collections for initial seeding...");
    }

    const usersCount = await (UserModel as any).countDocuments();
    if (usersCount === 0) {
      await (UserModel as any).create({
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
      });
      console.log("🌱 Seeded default DBA user");
    }

    const collegesCount = await (CollegeModel as any).countDocuments();
    if (collegesCount === 0) {
      await (CollegeModel as any).insertMany([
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
      ]);
      console.log("🌱 Seeded default colleges");
    }

    const settingsCount = await (SettingsModel as any).countDocuments();
    if (settingsCount === 0) {
      await (SettingsModel as any).create({
        key: 'global_settings',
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
        },
        economics: {
          globalCommissionPct: 50,
          pauseSalaryCalc: false,
          writerPayoutPct: 40,
          adminPayoutPct: 10,
          sharingConfig: {
            headAdminPct: 5,
            collegeAdminPct: 5
          },
          writerShare: 70,
          dbaShare: 30
        }
      });
      console.log("🌱 Seeded default settings and pricing");
    }
  } catch (err) {
    console.error("Error seeding initial MongoDB data:", err);
  }
}
