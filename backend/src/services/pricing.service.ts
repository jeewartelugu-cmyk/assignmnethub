import { PricingRepository } from "../repositories/pricing.repository";
import { SocketManager } from "../socket/socket.manager";

export class PricingService {
  static async getPricing() {
    return PricingRepository.getPricing();
  }

  static async updatePricing(pricingData: any) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [SERVICE] Update Pricing Engine triggered.`);
    this.validatePricing(pricingData);
    const updated = await PricingRepository.setPricing(pricingData);
    console.log(`[${timestamp}] [SERVICE] Update Pricing Engine completed successfully.`);
    // Real-time: all clients (order calculator, landing page) see new pricing immediately
    try { SocketManager.emitGlobal('settings:updated', { section: 'pricing', data: updated }); } catch (e) {}
    return updated;
  }

  static async updateService(id: string, updates: any) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [SERVICE] Partial Update for Service ID: ${id} triggered.`);
    const current = await PricingRepository.getPricing();
    const serviceIndex = current.services.findIndex((s: any) => s.id === id);
    if (serviceIndex === -1) throw new Error(`Service with ID ${id} not found`);
    
    const updatedServices = current.services.map((s: any) => s.id === id ? { ...s, ...updates } : s);
    const updatedPricing = { ...current, services: updatedServices, updatedAt: Date.now() };
    this.validatePricing(updatedPricing);
    const res = await PricingRepository.setPricing(updatedPricing);
    console.log(`[${timestamp}] [SERVICE] Partial Update for Service ID: ${id} completed.`);
    return res;
  }

  static async deleteService(id: string) {
    console.log(`Service Delete Request for ${id}`);
    const current = await PricingRepository.getPricing();
    const serviceIndex = current.services.findIndex((s: any) => s.id === id);
    if (serviceIndex === -1) throw new Error(`Service with ID ${id} not found`);

    const updatedServices = current.services.filter((s: any) => s.id !== id);
    const updatedPricing = { ...current, services: updatedServices, updatedAt: Date.now() };
    const res = await PricingRepository.setPricing(updatedPricing);
    console.log("Pricing Updated");
    return res;
  }

  static async toggleService(id: string) {
    console.log(`Service Toggle Request for ${id}`);
    const current = await PricingRepository.getPricing();
    const serviceIndex = current.services.findIndex((s: any) => s.id === id);
    if (serviceIndex === -1) throw new Error(`Service with ID ${id} not found`);

    const updatedServices = current.services.map((s: any) => s.id === id ? { ...s, isActive: !s.isActive } : s);
    const updatedPricing = { ...current, services: updatedServices, updatedAt: Date.now() };
    const res = await PricingRepository.setPricing(updatedPricing);
    console.log("Pricing Updated");
    return res;
  }

  private static validatePricing(pricingData: any) {
    if (!pricingData.services || !Array.isArray(pricingData.services)) {
      throw new Error("Invalid pricing data: services must be an array");
    }

    const names = new Set();
    for (const service of pricingData.services) {
      if (!service.name || service.name.trim() === "") {
        throw new Error("Service name cannot be empty");
      }
      if (names.has(service.name.toLowerCase())) {
        throw new Error(`Duplicate service name: ${service.name}`);
      }
      names.add(service.name.toLowerCase());

      if (service.price < 0) {
        throw new Error(`Price for ${service.name} cannot be negative`);
      }
      if (service.paperPricingEnabled && service.paperPricePerPage < 0) {
        throw new Error(`Paper price for ${service.name} cannot be negative`);
      }
      if (service.materialCostEnabled && service.materialCost < 0) {
        throw new Error(`Material cost for ${service.name} cannot be negative`);
      }
      if (service.urgencyChargeEnabled && service.urgencyCharge < 0) {
        throw new Error(`Urgency charge for ${service.name} cannot be negative`);
      }
    }
  }

  static async getSettings() {
    return PricingRepository.getSettings();
  }

  static async updateSettings(settingsData: any, user?: any) {
    // Track maintenance mode ON/OFF transitions in a history log so the DBA can
    // see when maintenance was enabled/disabled, by whom, and why.
    if (settingsData.general && typeof settingsData.general.maintenanceMode === 'boolean') {
      try {
        const existing = await PricingRepository.getSettings();
        const wasOn = !!existing?.general?.maintenanceMode;
        const isOn = !!settingsData.general.maintenanceMode;
        if (wasOn !== isOn) {
          const historyEntry = {
            action: isOn ? 'ENABLED' : 'DISABLED',
            reason: settingsData.general.maintenanceReason || existing?.general?.maintenanceReason || '',
            performedBy: user ? (user.name || user.userId || user.adminId || user.id) : 'DBA',
            timestamp: Date.now()
          };
          const history = [...(existing?.general?.maintenanceHistory || []), historyEntry];
          settingsData.general.maintenanceHistory = history;
        } else if (!settingsData.general.maintenanceHistory) {
          settingsData.general.maintenanceHistory = existing?.general?.maintenanceHistory || [];
        }
      } catch (e) {
        console.error("[PricingService] Failed to record maintenance history:", e);
      }
    }

    const updated = await PricingRepository.setSettings(settingsData);
    if (!updated) throw new Error("Failed to persist updated settings in MongoDB");

    try {
      const { AuditLogModel } = await import("../models/system.model");
      const { IdGenerator } = await import("../utils/id.util");
      const isRevenueUpdate = settingsData.economics !== undefined;
      await (AuditLogModel as any).create([{
        id: IdGenerator.generate(),
        action: isRevenueUpdate ? 'REVENUE_SHARE_UPDATED' : 'SETTINGS_UPDATED',
        adminId: user ? (user.userId || user.adminId || user.id) : 'system',
        adminName: user ? user.name : 'System',
        timestamp: Date.now(),
        details: isRevenueUpdate 
          ? `Revenue sharing percentages updated: Writer Share = ${settingsData.economics?.writerShare}%, DBA Share = ${settingsData.economics?.dbaShare}%.`
          : `Global settings updated.`
      }]);
    } catch (err) {
      console.error("Failed to write settings update audit log:", err);
    }

    // Real-time: all clients refresh settings immediately (UPI, QR, announcements, revenue)
    try { SocketManager.emitGlobal('settings:updated', { section: 'global', data: updated }); } catch (e) {}

    return updated;
  }
}
