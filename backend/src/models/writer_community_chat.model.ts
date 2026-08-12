import mongoose, { Schema, Document } from "mongoose";

export interface IWriterCommunityChatDocument extends Document {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  writerId?: string;
  avatarUrl?: string;
  text: string;
  attachments: {
    id: string;
    name: string;
    url: string;
    size: number;
    mimeType: string;
  }[];
  isPinned?: boolean;
  pinnedBy?: string;
  replyTo?: {
    messageId: string;
    senderName: string;
    text: string;
  };
  readBy: string[];
  createdAt: number;
}

const WriterCommunityChatSchema = new Schema({
  id:          { type: String, required: true, unique: true },
  senderId:    { type: String, required: true },
  senderName:  { type: String, required: true },
  senderRole:  { type: String, required: true },
  writerId:    { type: String },
  avatarUrl:   { type: String },
  text:        { type: String, default: '' },
  attachments: [{
    id:       { type: String, required: true },
    name:     { type: String, required: true },
    url:      { type: String, required: true },
    size:     { type: Number, default: 0 },
    mimeType: { type: String, default: 'application/octet-stream' }
  }],
  isPinned:    { type: Boolean, default: false },
  pinnedBy:    { type: String },
  replyTo:     {
    messageId:  { type: String },
    senderName: { type: String },
    text:       { type: String }
  },
  readBy:      [{ type: String }],
  createdAt:   { type: Number, default: Date.now, index: true }
}, { timestamps: false });

export const WriterCommunityChatModel = mongoose.models.WriterCommunityChat || mongoose.model("WriterCommunityChat", WriterCommunityChatSchema, "writer_community_chats");
