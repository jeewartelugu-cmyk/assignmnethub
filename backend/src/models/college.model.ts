import mongoose, { Schema } from "mongoose";

// Helper function to normalize strings
function normalizeName(name: string): string {
  return (name || '').toLowerCase().replace(/[\s\-_'".]+/g, '');
}

const CollegeSchema = new Schema({
  id:             { type: String, required: true, unique: true },
  name:           { type: String, required: true },
  shortName:      { type: String, required: true },
  normalizedName: { type: String, unique: true, sparse: true },
  adminName:      { type: String },
  adminEmail:     { type: String },
  status:         { type: String, default: 'ACTIVE' },
  addedDate:      { type: String },
  isApproved:     { type: Boolean, default: false },
  // Soft-delete / freeze
  isFrozen:       { type: Boolean, default: false },
  frozenAt:       { type: Number },
  frozenReason:   { type: String },
  isDeleted:      { type: Boolean, default: false },
  deletedAt:      { type: Number },
  deletedBy:      { type: String },
  // Audit
  createdBy:      { type: String },
  updatedBy:      { type: String },
}, { timestamps: true });

// Pre-save hook to populate normalizedName automatically
// Pre-save: auto-compute normalizedName
CollegeSchema.pre('save', function (next) {
  if (this.name) {
    this.normalizedName = normalizeName(this.name as string);
  }
});

// Indexes
CollegeSchema.index({ name: 1 });
CollegeSchema.index({ shortName: 1 }, { unique: true, sparse: true });
CollegeSchema.index({ normalizedName: 1 }, { unique: true, sparse: true }); // <-- Added
CollegeSchema.index({ isDeleted: 1 });
CollegeSchema.index({ isFrozen: 1 });

export { normalizeName };
export const CollegeModel = mongoose.models.College || mongoose.model("College", CollegeSchema, "colleges");