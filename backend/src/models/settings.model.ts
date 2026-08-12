import mongoose, { Schema } from "mongoose";

const SettingsSchema = new Schema({
  key: { type: String, required: true, unique: true, default: 'global_settings' },
  general: { type: Schema.Types.Mixed },
  design: { type: Schema.Types.Mixed },
  security: { type: Schema.Types.Mixed },
  pricingEngine: { type: Schema.Types.Mixed },
  dataRetention: { type: Schema.Types.Mixed }
}, { timestamps: true, strict: false });


export const SettingsModel = mongoose.models.Settings || mongoose.model("Settings", SettingsSchema, "settings");
