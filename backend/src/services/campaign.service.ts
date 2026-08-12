import { CampaignRepository } from "../repositories/campaign.repository";
import { UserRepository } from "../repositories/user.repository";
import { SocketManager } from "../socket/socket.manager";

export class CampaignService {
  static async getCampaigns() {
    return CampaignRepository.getAllCampaigns();
  }

  static async getCoupons() {
    return CampaignRepository.getAllCoupons();
  }

  static async createCampaign(campaignData: any) {
    const result = await CampaignRepository.createCampaign(campaignData);
    // Real-time: landing page + customer dashboard see new coupon/announcement immediately
    try { SocketManager.emitGlobal('campaign:updated', { action: 'created', campaign: result }); } catch (e) {}
    return result;
  }

  /**
   * Claim flow: the customer must supply their registered email. If it isn't
   * registered yet, the caller (frontend) redirects them to register first —
   * we signal that clearly via the `requiresRegistration` flag on the error.
   */
  static async claimCoupon(campaignId: string, email: string) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error("Email is required to claim a coupon");
    }

    const user = await UserRepository.findByLogin(normalizedEmail);
    if (!user) {
      const err: any = new Error("This email is not registered yet. Please register first to claim this coupon.");
      err.requiresRegistration = true;
      throw err;
    }

    const campaign = await CampaignRepository.findCampaignById(campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }
    if (campaign.isActive === false) {
      throw new Error("Campaign disabled");
    }
    if (campaign.remainingCoupons <= 0) {
      throw new Error("All coupons claimed");
    }

    const alreadyClaimed = await CampaignRepository.hasUserClaimedCampaign(user.id, campaignId);
    if (alreadyClaimed) {
      throw new Error("You have already claimed a coupon for this campaign");
    }

    const claimed = await CampaignRepository.claimCoupon(campaign, user.id, normalizedEmail);

    // Real-time: remaining coupon count updates instantly across DBA Dashboard,
    // Customer Dashboard, and Landing Page.
    try {
      const updatedCampaign = await CampaignRepository.findCampaignById(campaignId);
      SocketManager.emitGlobal('campaign:updated', { action: 'claimed', campaign: updatedCampaign });
    } catch (e) {}

    return claimed;
  }

  static async getMyCoupons(userId: string) {
    return CampaignRepository.getClaimedCouponsByUserId(userId);
  }

  static async updateCampaign(id: string, updates: any) {
    const result = await CampaignRepository.updateCampaign(id, updates);
    // Real-time: broadcast campaign changes globally
    try { SocketManager.emitGlobal('campaign:updated', { action: 'updated', campaign: result }); } catch (e) {}
    return result;
  }

  static async deleteCampaign(id: string) {
    const result = await CampaignRepository.deleteCampaign(id);
    // Real-time: inform clients campaign is gone
    try { SocketManager.emitGlobal('campaign:updated', { action: 'deleted', id }); } catch (e) {}
    return result;
  }
}
