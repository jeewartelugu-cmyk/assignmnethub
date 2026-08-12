import mongoose from "mongoose";
import { SettingsModel } from "../models/settings.model";

export class PricingRepository {
  static async getPricing() {
    try {
      let settings = await (SettingsModel as any).findOne({ key: 'global_settings' }).lean();
      if (!settings) {
        settings = await (SettingsModel as any).create({ key: 'global_settings' });
      }
      return (settings as any).pricingEngine || { services: [], updatedAt: Date.now() };
    } catch (e: any) {
      console.error("[PricingRepository] Error in getPricing:", e);
      return { services: [], updatedAt: Date.now() };
    }
  }

  static async setPricing(pricing: any) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [REPOSITORY] Writing Pricing Engine update...`);
    
    try {
      let settings = await (SettingsModel as any).findOneAndUpdate(
        { key: 'global_settings' },
        { $set: { pricingEngine: pricing } },
        { returnDocument: 'after', upsert: true }
      ).lean();
      return (settings as any).pricingEngine;
    } catch (e: any) {
      console.error("[PricingRepository] Error in setPricing:", e);
      throw e;
    }
  }

  static async getSettings() {
    try {
      let settings = await (SettingsModel as any).findOne({ key: 'global_settings' }).lean();
      if (!settings) {
        settings = await (SettingsModel as any).create({ key: 'global_settings' });
      }
      return settings;
    } catch (e: any) {
      console.error("[PricingRepository] Error in getSettings:", e);
      throw e;
    }
  }

  static async setSettings(settingsData: any) {
    try {
      const updated = await (SettingsModel as any).findOneAndUpdate(
        { key: 'global_settings' },
        { $set: settingsData },
        { returnDocument: 'after', upsert: true }
      ).lean();
      return updated;
    } catch (e: any) {
      console.error("[PricingRepository] Error in setSettings:", e);
      throw e;
    }
  }
}
