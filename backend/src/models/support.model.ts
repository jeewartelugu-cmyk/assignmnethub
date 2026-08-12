import mongoose, { Schema } from "mongoose";

const SupportTicketSchema = new Schema({
  id:        { type: String, required: true, unique: true },
  userId:    { type: String, required: true, index: true },
  subject:   { type: String, required: true },
  message:   { type: String },
  status:    { type: String, default: 'OPEN', index: true },
  // Soft-delete
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Number },
  deletedBy: { type: String },
  // Audit
  createdBy: { type: String },
  updatedBy: { type: String },
}, { timestamps: true, strict: false });

SupportTicketSchema.index({ isDeleted: 1 });

export const SupportTicketModel = mongoose.models.SupportTicket || mongoose.model("SupportTicket", SupportTicketSchema, "support_tickets");
