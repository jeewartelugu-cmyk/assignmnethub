import mongoose, { Schema } from "mongoose";

const ArchivedOrderSchema = new Schema({
  id: { type: String, required: true, index: true },
  archivedAt: { type: Number, default: Date.now }
}, { timestamps: true, strict: false });

const ArchivedChatSchema = new Schema({
  id: { type: String, required: true, index: true },
  orderId: { type: String, index: true },
  messages: [{ type: Schema.Types.Mixed }],
  archivedAt: { type: Number, default: Date.now }
}, { timestamps: true, strict: false });

const ArchivedNotificationSchema = new Schema({
  id: { type: String, required: true, index: true },
  archivedAt: { type: Number, default: Date.now }
}, { timestamps: true, strict: false });

const ArchivedSupportTicketSchema = new Schema({
  id: { type: String, required: true, index: true },
  archivedAt: { type: Number, default: Date.now }
}, { timestamps: true, strict: false });

const ArchivedActivityLogSchema = new Schema({
  id: { type: String, required: true, index: true },
  archivedAt: { type: Number, default: Date.now }
}, { timestamps: true, strict: false });

export const ArchivedOrderModel = mongoose.models.ArchivedOrder || mongoose.model("ArchivedOrder", ArchivedOrderSchema, "archived_orders");
export const ArchivedChatModel = mongoose.models.ArchivedChat || mongoose.model("ArchivedChat", ArchivedChatSchema, "archived_chats");
export const ArchivedNotificationModel = mongoose.models.ArchivedNotification || mongoose.model("ArchivedNotification", ArchivedNotificationSchema, "archived_notifications");
export const ArchivedSupportTicketModel = mongoose.models.ArchivedSupportTicket || mongoose.model("ArchivedSupportTicket", ArchivedSupportTicketSchema, "archived_support_tickets");
export const ArchivedActivityLogModel = mongoose.models.ArchivedActivityLog || mongoose.model("ArchivedActivityLog", ArchivedActivityLogSchema, "archived_activity_logs");
