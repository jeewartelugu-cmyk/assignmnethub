import mongoose, { Schema } from "mongoose";

const ApplicationSchema = new Schema({
  id:           { type: String, required: true, unique: true },
  name:         { type: String, required: true },
  email:        { type: String, required: true,
                  match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format'] },
  // Lowercased/trimmed email used purely for uniqueness enforcement at the DB level
  emailNormalized: { type: String, index: true },
  collegeId:    { type: String, index: true },
  collegeName:  { type: String },
  // Normalized (lowercase, spaces/special-chars stripped) college name, used to
  // detect and suggest existing colleges instead of creating near-duplicates.
  collegeNormalized: { type: String, index: true },
  status:       { type: String, default: 'PENDING', index: true },
  role:         { type: String, default: 'WRITER' },
  // Soft-delete
  isDeleted:    { type: Boolean, default: false },
  deletedAt:    { type: Number },
  deletedBy:    { type: String },
  // Audit
  createdBy:    { type: String },
  updatedBy:    { type: String },
}, { timestamps: true, strict: false });

// Indexes
ApplicationSchema.index({ isDeleted: 1 });
// One application per email, period — regardless of role/status. Only a DBA
// explicitly deleting the application/account frees the email up again.
ApplicationSchema.index({ emailNormalized: 1 }, { unique: true, sparse: true });

ApplicationSchema.pre('save', function (this: any, next: (err?: Error) => void) {
  if (this.email) this.emailNormalized = String(this.email).trim().toLowerCase();
  if (this.collegeName) this.collegeNormalized = String(this.collegeName).toLowerCase().replace(/[\s\-_'".]+/g, '');
  next();
});

export const ApplicationModel = mongoose.models.Application || mongoose.model("Application", ApplicationSchema, "applications");
