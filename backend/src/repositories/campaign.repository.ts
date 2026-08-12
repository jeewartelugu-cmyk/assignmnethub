import { CampaignModel, ClaimedCouponModel } from "../models/campaign.model";
import { IdGenerator } from "../utils/id.util";

export class CampaignRepository {
  static async getAllCampaigns() {
    try {
      return await (CampaignModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in getAllCampaigns:", e);
      throw e;
    }
  }

  static async getAllCoupons() {
    try {
      return await (ClaimedCouponModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in getAllCoupons:", e);
      throw e;
    }
  }

  static async findCampaignById(id: string) {
    try {
      return await (CampaignModel as any).findOne({ id }).lean();
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in findCampaignById:", e);
      throw e;
    }
  }

  static async createCampaign(campaign: any) {
    const prefix = String(campaign.couponPrefix || campaign.couponCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const newCampaign = { 
      ...campaign, 
      id: IdGenerator.generate(),
      couponPrefix: prefix || undefined,
      isActive: campaign.isActive !== undefined ? campaign.isActive : true,
      createdAt: Date.now(),
      remainingCoupons: campaign.totalCoupons
    };
    try {
      const doc = await (CampaignModel as any).create(newCampaign);
      return doc.toObject ? doc.toObject() : doc;
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in createCampaign:", e);
      throw e;
    }
  }

  static async getClaimedCouponsByUserId(userId: string) {
    try {
      return await (ClaimedCouponModel as any).find({ userId }).lean();
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in getClaimedCouponsByUserId:", e);
      throw e;
    }
  }

  static async hasUserClaimedCampaign(userId: string, campaignId: string) {
    try {
      const found = await (ClaimedCouponModel as any).findOne({ campaignId, userId }).lean();
      return !!found;
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in hasUserClaimedCampaign:", e);
      throw e;
    }
  }

  /** Generates a unique per-customer coupon code: PREFIX + 5-8 random uppercase alphanumerics */
  private static generateUniqueSuffix(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const len = 5 + Math.floor(Math.random() * 4); // 5-8 chars
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  /**
   * Atomically reserves one coupon unit for the given campaign (remainingCoupons
   * only decrements while > 0, preventing over-claiming under concurrency), then
   * generates and stores a code that is guaranteed unique across all customers
   * (retries on the rare random collision, backed by a unique DB index).
   */
  static async claimCoupon(campaign: any, userId: string, email: string) {
    const reserved = await (CampaignModel as any).findOneAndUpdate(
      { id: campaign.id, remainingCoupons: { $gt: 0 } },
      { $inc: { remainingCoupons: -1 } },
      { new: true }
    ).lean();

    if (!reserved) {
      throw new Error("All coupons claimed");
    }

    const prefix = String(campaign.couponPrefix || campaign.couponCode || campaign.name || 'CPN')
      .toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 10) || 'CPN';

    let lastErr: any = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = `${prefix}${this.generateUniqueSuffix()}`;
      
      // Explicit MongoDB collision check before attempting write
      const existingCode = await (ClaimedCouponModel as any).findOne({ code }).lean();
      if (existingCode) {
        continue; // Collision detected, try another suffix
      }

      const claimedCoupon = {
        id: IdGenerator.generate(),
        campaignId: campaign.id,
        campaignName: campaign.name,
        discountPercentage: campaign.discountPercentage,
        code,
        userId,
        email,
        status: 'AVAILABLE',
        claimedAt: Date.now()
      };

      try {
        const doc = await (ClaimedCouponModel as any).create(claimedCoupon);
        return doc.toObject ? doc.toObject() : doc;
      } catch (e: any) {
        lastErr = e;
        // 11000 = duplicate key — retry code generation
        if (e?.code !== 11000) break;
      }
    }

    // Could not persist the claim — release the reserved unit back
    await (CampaignModel as any).updateOne({ id: campaign.id }, { $inc: { remainingCoupons: 1 } });
    console.error("[CampaignRepository] MongoDB Error in claimCoupon:", lastErr);
    if (lastErr?.code === 11000) {
      throw new Error("Already claimed");
    }
    throw lastErr || new Error("Failed to claim coupon");
  }

  static async updateCampaign(id: string, updates: any) {
    try {
      const updated = await (CampaignModel as any).findOneAndUpdate(
        { id },
        { $set: updates },
        { returnDocument: 'after' }
      ).lean();
      return updated;
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in updateCampaign:", e);
      throw e;
    }
  }

  static async deleteCampaign(id: string) {
    try {
      const res = await (CampaignModel as any).deleteOne({ id });
      return res.deletedCount > 0;
    } catch (e: any) {
      console.error("[CampaignRepository] MongoDB Error in deleteCampaign:", e);
      throw e;
    }
  }
}
