import mongoose, { Schema } from "mongoose";

const NotificationSchema = new Schema({
  id:           { type: String, required: true, unique: true },
  title:        { type: String },
  message:      { type: String },
  targetUserId: { type: String, index: true },
  isGlobal:     { type: Boolean, default: false },
  isRead:       { type: Boolean, default: false },
  timestamp:    { type: Number, index: true },
  type:         { type: String },
  // Audit
  createdBy:    { type: String },
  updatedBy:    { type: String },
}, { timestamps: true });

NotificationSchema.index({ isRead: 1 });
NotificationSchema.index({ timestamp: -1 });

export const NotificationModel = mongoose.models.Notification || mongoose.model("Notification", NotificationSchema, "notifications");
