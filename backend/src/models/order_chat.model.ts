import mongoose, { Schema, Document } from "mongoose";

export interface IOrderChatDocument extends Document {
  id: string;
  orderId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  writerId?: string;
  text: string;
  attachments: {
    id: string;
    name: string;
    url: string;
    size: number;
    mimeType: string;
  }[];
  isDeliveryFile?: boolean;
  readBy: string[];
  createdAt: number;
  updatedAt: number;
}

const OrderChatSchema = new Schema<IOrderChatDocument>({
  id:             { type: String, required: true, unique: true },
  orderId:        { type: String, required: true, index: true },
  senderId:       { type: String, required: true },
  senderName:     { type: String, required: true },
  senderRole:     { type: String, required: true },
  writerId:       { type: String },
  text:           { type: String, default: '' },
  attachments:    [{
    id:       { type: String, required: true },
    name:     { type: String, required: true },
    url:      { type: String, required: true },
    size:     { type: Number, default: 0 },
    mimeType: { type: String, default: 'application/octet-stream' }
  }],
  isDeliveryFile: { type: Boolean, default: false },
  readBy:         [{ type: String }],
  createdAt:      { type: Number, default: Date.now, index: true }
}, { timestamps: false });

export const OrderChatModel = mongoose.models.OrderChat || mongoose.model<IOrderChatDocument>("OrderChat", OrderChatSchema, "order_chats");
