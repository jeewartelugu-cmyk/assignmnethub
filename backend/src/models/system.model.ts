import mongoose, { Schema } from "mongoose";

// ─── Salary Record ──────────────────────────────────────────────────────────
const SalarySchema = new Schema({
  id:            { type: String, required: true, unique: true },
  writerId:      { type: String, required: true, index: true },
  orderId:       { type: String, required: true, index: true },  // FK → orders
  month:         { type: String, required: true },
  year:          { type: Number, required: true },
  amount:        { type: Number, required: true, default: 0 },
  paymentStatus: { type: String, required: true, default: 'PENDING',
                   enum: { values: ['PENDING', 'PAID'], message: '{VALUE} is not a valid payment status' } },
  paidAt:        { type: Number },
  paidBy:        { type: String },
  // Audit
  createdBy:     { type: String },
  updatedBy:     { type: String },
}, { timestamps: true, strict: false });

// Composite unique: one salary per writer per month per year
SalarySchema.index({ writerId: 1, month: 1, year: 1 }, { unique: true });
SalarySchema.index({ paymentStatus: 1 });

// ─── Audit Log ──────────────────────────────────────────────────────────────
const AuditLogSchema = new Schema({
  id:        { type: String, required: true, unique: true },
  action:    { type: String, required: true },
  adminId:   { type: String },
  adminName: { type: String },
  targetId:  { type: String },
  details:   { type: String },
  timestamp: { type: Number, default: Date.now, index: true },
  // Audit self-reference
  createdBy: { type: String },
}, { timestamps: true, strict: false });

AuditLogSchema.index({ action: 1 });
AuditLogSchema.index({ adminId: 1 });

// ─── Maintenance Log ─────────────────────────────────────────────────────────
const MaintenanceLogSchema = new Schema({
  id:             { type: String, required: true, unique: true },
  operation:      { type: String, required: true },
  recordsRemoved: { type: Number, default: 0 },
  timestamp:      { type: Number, default: Date.now },
  performedBy:    { type: String },
}, { timestamps: true, strict: false });

export const SalaryModel = mongoose.models.Salary || mongoose.model("Salary", SalarySchema, "salaries");
export const AuditLogModel = mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema, "audit_logs");
export const MaintenanceLogModel = mongoose.models.MaintenanceLog || mongoose.model("MaintenanceLog", MaintenanceLogSchema, "maintenance_logs");
