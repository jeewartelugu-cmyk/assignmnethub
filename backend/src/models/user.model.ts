import mongoose, { Schema, Document } from "mongoose";

export interface IUserDocument extends Document {
  id: string;
  userId?: string;
  adminId?: string;
  name: string;
  email: string;
  role: string;
  password?: string;
  phone?: string;
  mobile?: string;
  dob?: string;
  accountStatus?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  collegeId?: string;
  collegeName?: string;
  permissions?: any;
  
  // --- Password Reset Fields ---
  resetPasswordOtp?: string;
  resetPasswordExpires?: Date;

  // Soft-delete
  isDeleted?: boolean;
  deletedAt?: number;
  deletedBy?: string;
  // Audit
  createdBy?: string;
  updatedBy?: string;
  // Optimistic locking
  version?: number;
  [key: string]: any;
}

const UserSchema = new Schema<IUserDocument>({
  id:             { type: String, required: true, unique: true },
  userId:         { type: String, unique: true, sparse: true },
  adminId:        { type: String, unique: true, sparse: true },
  name:           { type: String, required: true },
  email:          { type: String, required: true, unique: true,
                    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format'] },
  role:           {
    type: String, required: true, index: true,
    enum: { values: ['CUSTOMER', 'WRITER', 'DBA'], message: '{VALUE} is not a valid role' }
  },
  password:       { type: String },
  // Phone: exactly 10 digits when provided
  phone:          { type: String, index: true, match: [/^\d{10}$/, 'Phone must be exactly 10 digits'] },
  mobile:         { type: String },
  dob:            { type: String },
  accountStatus:  { type: String, default: 'ACTIVE' },
  emailVerified:  { type: Boolean, default: false },
  phoneVerified:  { type: Boolean, default: false },
  collegeId:      { type: String, index: true },
  collegeName:    { type: String },
  permissions:    { type: Schema.Types.Mixed },

  // --- Password Reset Fields ---
  resetPasswordOtp: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },

  // Soft-delete
  isDeleted:      { type: Boolean, default: false },
  deletedAt:      { type: Number },
  deletedBy:      { type: String },
  // Audit
  createdBy:      { type: String },
  updatedBy:      { type: String },
  // Optimistic locking
  version:        { type: Number, default: 0 },
}, { timestamps: true });

// Compound indexes


export const UserModel = mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema, "users");