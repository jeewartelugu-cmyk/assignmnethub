import mongoose, { Schema } from "mongoose";

// ─── Campaign (Coupons / Announcements / Countdown offers) ───────────────────
const CampaignSchema = new Schema({
  id:                  { type: String, required: true, unique: true },
  type:                { type: String, default: 'COUPON' }, // COUPON | ANNOUNCEMENT | COUNTDOWN
  name:                { type: String, required: true },
  // DBA only enters a short prefix (e.g. "MID", "WELCOME"); every customer that
  // claims gets their own unique generated code built from this prefix.
  couponPrefix:        { type: String },
  couponCode:          { type: String },  // legacy/back-compat field, mirrors couponPrefix
  discountPercentage:  { type: Number, min: 0, max: 100 },
  totalCoupons:        { type: Number },
  remainingCoupons:    { type: Number },
  isActive:            { type: Boolean, default: true },
  // Soft-delete
  isDeleted:           { type: Boolean, default: false },
  deletedAt:           { type: Number },
  deletedBy:           { type: String },
  // Audit
  createdBy:           { type: String },
  updatedBy:           { type: String },
  createdAt:           { type: Number },
}, { timestamps: true, strict: false });

CampaignSchema.index({ type: 1 });
CampaignSchema.index({ isDeleted: 1 });
// Composite unique: couponCode must be unique when not deleted
CampaignSchema.index({ couponCode: 1 }, { unique: true, sparse: true });

// ─── Claimed Coupon ──────────────────────────────────────────────────────────
const ClaimedCouponSchema = new Schema({
  id:                  { type: String, required: true, unique: true },
  campaignId:          { type: String, required: true, index: true },
  campaignName:        { type: String },
  discountPercentage:  { type: Number },
  // Unique code generated specifically for this customer: prefix + 5-8 random
  // uppercase alphanumeric characters. Never reused across customers.
  code:                { type: String, required: true },
  userId:              { type: String, required: true, index: true },
  email:               { type: String, index: true },
  status:              { type: String, default: 'ACTIVE' },
  claimedAt:           { type: Number },
  // Audit
  createdBy:           { type: String },
  updatedBy:           { type: String },
}, { timestamps: true, strict: false });

// A code must never be shared between customers.
ClaimedCouponSchema.index({ code: 1 }, { unique: true });
// The same customer must not be able to claim the same campaign twice.
ClaimedCouponSchema.index({ campaignId: 1, userId: 1 }, { unique: true });

export const CampaignModel = mongoose.models.Campaign || mongoose.model("Campaign", CampaignSchema, "campaigns");
export const ClaimedCouponModel = mongoose.models.ClaimedCoupon || mongoose.model("ClaimedCoupon", ClaimedCouponSchema, "claimed_coupons");
