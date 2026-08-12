import mongoose, { Schema, Document } from "mongoose";

const OrderSchema = new Schema({
  id:               { type: String, required: true, unique: true, index: true },
  orderId:          { type: String, unique: true, sparse: true, index: true },
  collegePrefix:    { type: String },
  orderSequence:    { type: Number },
  // Foreign keys (references)
  userId:           { type: String, required: true, index: true },
  writerId:         { type: String, index: true },
  currentOwnerId:   { type: String, index: true },
  collegeId:        { type: String, index: true },
  // Order details
  userName:         { type: String },
  userEmail:        { type: String, index: true },
  userPhone:        { type: String },
  collegeName:      { type: String },
  subject:          { type: String },
  assignmentType:   { type: String },
  deadline:         { type: String },
  description:      { type: String },
  // Assignment files (final work)
  assignmentFiles:  [{ type: String }],
  // Delivery proof files and images (screenshots, photos)
  proofFiles:       [{ type: String }],
  proofImages:      [{ type: String }],
  files:            [{ type: String }],
  status:           { type: String, required: true, default: 'PENDING_PAYMENT', index: true },
  pricing:          { type: Schema.Types.Mixed },
  totalAmount:      { type: Number, required: true, default: 0 },
  currentOwnerName: { type: String },
  statusHistory:    [{ type: Schema.Types.Mixed }],
  messages:         [{ type: Schema.Types.Mixed }],
  workingFiles:     [{ type: String }],
  deliveryNotes:    { type: String },
  deliveryMethod:   { type: String },
  deliveryProofVerified: { type: Boolean, default: false },
  deliveryProofVerifiedAt: { type: Number },
  deliveryHistory:  [{ type: Schema.Types.Mixed }],
  customerConfirmed: { type: Boolean, default: false },
  customerConfirmedAt: { type: Number },
  customerConfirmedBy: { type: String },
  salaryReleased:   { type: Boolean, default: false },
  salaryReleasedAt: { type: Number },
  completedByRole: { type: String, enum: ['WRITER', 'DBA'] },
  completedById:   { type: String },
  completedAt:      { type: Number },
  receivedIP:      { type: String },
  receivedDevice:  { type: String },
  revisions:        [{ type: Schema.Types.Mixed }],
  activityLogs:     [{ type: Schema.Types.Mixed }],
  deliveryTime:     { type: Number },
  isUrgent:         { type: Boolean },
  adminMessage:     { type: String },
  completedFiles:   [{ type: String }],
  paymentProof:     { type: String },
  paymentStatus:    { type: String },
  // Revenue snapshot (immutable once set)
  writerPercentage: {
    type: Number,
    min: [0, 'Writer percentage must be 0-100'],
    max: [100, 'Writer percentage must be 0-100']
  },
  dbaPercentage: {
    type: Number,
    min: [0, 'DBA percentage must be 0-100'],
    max: [100, 'DBA percentage must be 0-100']
  },
  writerShare:      { type: Number },
  dbaShare:         { type: Number },
  writerEarnings:   { type: Number },
  dbaEarnings:      { type: Number },
  salaryStatus:     { type: String, default: 'PENDING' },
  leaveReason:      { type: String },
  cancelReason:     { type: String },
  ownershipHistory: [{ type: Schema.Types.Mixed }],
  rejectedBy:       [{ type: String }],
  timeline:         [{ type: Schema.Types.Mixed }],
  // Soft-delete
  isDeleted:        { type: Boolean, default: false },
  deletedAt:        { type: Number },
  deletedBy:        { type: String },
  // Audit
  createdBy:        { type: String },
  updatedBy:        { type: String },
  // Optimistic locking
  version:          { type: Number, default: 0 },
  createdAt:        { type: Number, index: true },
  updatedAt:        { type: Number },
}, { timestamps: true, strict: false });

// Validate writer + dba = 100 when both present
OrderSchema.pre('save', function (this: any, next: (err?: Error) => void) {
  const w = this.writerPercentage as number | undefined;
  const d = this.dbaPercentage as number | undefined;
  if (w !== undefined && d !== undefined && w + d !== 100) {
    return next(new Error(`writerPercentage (${w}) + dbaPercentage (${d}) must equal 100`));
  }
  next();
});



// Counter schema for college-wise order sequence
const CounterSchema = new Schema({
  collegeId:        { type: String, required: true, unique: true },
  collegePrefix:    { type: String, required: true },
  lastOrderNumber: { type: Number, required: true, default: 0 },
  updatedAt:        { type: Number, default: Date.now }
});

export const CounterModel = mongoose.models.Counter || mongoose.model('Counter', CounterSchema, 'counters');

export const OrderModel = mongoose.models.Order || mongoose.model("Order", OrderSchema, "orders");
