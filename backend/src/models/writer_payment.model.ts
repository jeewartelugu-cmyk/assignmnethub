import mongoose from "mongoose";

// ─── Writer Payment (Salary Record per Month) ────────────────────────────────
const writerPaymentSchema = new mongoose.Schema({
  id:             { type: String, required: true, unique: true },
  paymentId:      { type: String, required: true, unique: true },
  writerId:       { type: String, required: true, index: true },
  writerUserId:   { type: String },
  writerName:     { type: String, required: true },
  collegeId:      { type: String, required: true, index: true },
  collegeName:    { type: String },
  month:          { type: String, required: true },
  year:           { type: Number, required: true },
  completedOrders:{ type: Number, default: 0 },
  totalSalary:    { type: Number, default: 0 },
  paidAmount:     { type: Number, default: 0 },
  pendingAmount:  { type: Number, default: 0 },
  transactionId:  { type: String, unique: true, sparse: true },
  paymentMethod:  { type: String },
  paymentStatus:  { type: String, required: true, default: 'PENDING',
                    enum: { values: ['PENDING', 'PAID'], message: '{VALUE} is not a valid payment status' } },
  paymentDate:    { type: Number },
  paidBy:         { type: String },
  remarks:        { type: String },
  // Audit
  createdBy:      { type: String },
  updatedBy:      { type: String },
  createdAt:      { type: Number, default: Date.now },
  updatedAt:      { type: Number, default: Date.now },
});

// Composite unique: one salary record per writer per month per year
writerPaymentSchema.index({ writerId: 1, month: 1, year: 1 }, { unique: true });
writerPaymentSchema.index({ paymentStatus: 1 });

// ─── Writer Payment Details (Bank / UPI info) ────────────────────────────────
const writerPaymentDetailsSchema = new mongoose.Schema({
  id:                  { type: String, required: true, unique: true },
  writerId:            { type: String, required: true, unique: true },
  writerUserId:        { type: String, unique: true, sparse: true },
  writerName:          { type: String },
  collegeId:           { type: String },
  collegeName:         { type: String },
  upiEnabled:          { type: Boolean, default: false },
  // UPI format validation: anything@bankname or phone@bank
  upiId:               { type: String, match: [/^[\w.\-+]+@[a-zA-Z]+$/, 'Invalid UPI format'] },
  bankEnabled:         { type: Boolean, default: false },
  accountHolderName:   { type: String },
  bankName:            { type: String },
  accountNumber:       { type: String },
  // IFSC: 4 letters + 0 + 6 alphanumeric
  ifscCode:            { type: String, match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC format'] },
  qrEnabled:           { type: Boolean, default: false },
  qrImageUrl:          { type: String },
  preferredMethod:     { type: String, default: 'UPI' },
  isVerified:          { type: Boolean, default: false },
  // Audit
  createdBy:           { type: String },
  updatedBy:           { type: String },
  createdAt:           { type: Number, default: Date.now },
  updatedAt:           { type: Number, default: Date.now },
});

export const WriterPaymentModel = mongoose.models.WriterPayment
  || mongoose.model("WriterPayment", writerPaymentSchema, "writer_payments");
export const WriterPaymentDetailsModel = mongoose.models.WriterPaymentDetails
  || mongoose.model("WriterPaymentDetails", writerPaymentDetailsSchema, "writer_payment_details");
