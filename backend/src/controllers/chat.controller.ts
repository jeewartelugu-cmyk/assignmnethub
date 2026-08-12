import { Request, Response } from "express";
import { OrderChatModel } from "../models/order_chat.model";
import { WriterCommunityChatModel } from "../models/writer_community_chat.model";
import { OrderModel } from "../models/order.model";
import { UserModel } from "../models/user.model";
import { getIO } from "../sockets/chat.socket";

export class ChatController {
  // ─── Order Chat ───────────────────────────────────────────────────────────
  static async getOrderChatMessages(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });

      const { orderId } = req.params;
      const order = await OrderModel.findOne({ $or: [{ id: orderId }, { orderId: orderId }] } as any);
      if (!order) return res.status(404).json({ error: "Order not found" });

      // Permission check: Customer (userId), Assigned Writer (writerId), or DBA
      const isCustomer = user.role === 'CUSTOMER' && (order.userId === user.id || order.userId === user.userId);
      const isWriter = user.role === 'WRITER' && (order.writerId === user.id || order.writerId === user.userId || order.writerId === user.adminId);
      const isDBA = user.role === 'DBA';

      if (!isCustomer && !isWriter && !isDBA) {
        return res.status(403).json({ error: "Access denied to order chat" });
      }

      const messages = await OrderChatModel.find({ orderId: order.id } as any).sort({ createdAt: 1 });
      res.json(messages);
    } catch (e: any) {
      console.error("[ChatController] getOrderChatMessages error:", e);
      res.status(500).json({ error: e.message || "Failed to load order messages" });
    }
  }

  static async sendOrderChatMessage(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });

      const { orderId } = req.params;
      const { text, attachments, isDeliveryFile } = req.body;

      const order = await OrderModel.findOne({ $or: [{ id: orderId }, { orderId: orderId }] } as any);
      if (!order) return res.status(404).json({ error: "Order not found" });

      const isCustomer = user.role === 'CUSTOMER' && (order.userId === user.id || order.userId === user.userId);
      const isWriter = user.role === 'WRITER' && (order.writerId === user.id || order.writerId === user.userId || order.writerId === user.adminId);
      const isDBA = user.role === 'DBA';

      if (!isCustomer && !isWriter && !isDBA) {
        return res.status(403).json({ error: "Access denied to send message in order chat" });
      }

      const messageId = `omsg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const writerId = user.role === 'WRITER' ? (user.adminId || user.userId || user.id) : undefined;

      const chatMsg = await OrderChatModel.create({
        id: messageId,
        orderId: order.id,
        senderId: user.id || user._id,
        senderName: user.name || 'User',
        senderRole: user.role,
        writerId,
        text: text || '',
        attachments: attachments || [],
        isDeliveryFile: !!isDeliveryFile,
        readBy: [user.id || user._id],
        createdAt: Date.now()
      });

      // If website chat delivery & files included, add to order assignmentFiles
      if ((isDeliveryFile || order.deliveryMethod === 'Website Chat') && attachments && attachments.length > 0) {
        const fileUrls = attachments.map((a: any) => a.url);
        await OrderModel.updateOne(
          { id: order.id } as any,
          {
            $addToSet: { assignmentFiles: { $each: fileUrls } },
            $push: {
              deliveryHistory: {
                method: 'Website Chat',
                files: fileUrls,
                deliveredBy: user.name,
                deliveredAt: Date.now()
              }
            }
          }
        );
      }

      // Socket IO notification
      try {
        const io = getIO();
        if (io) {
          io.to(`order:${order.id}`).emit("new_order_message", chatMsg);
        }
      } catch (err) {
        console.warn("[ChatController] Socket broadcast warning:", err);
      }

      res.status(201).json(chatMsg);
    } catch (e: any) {
      console.error("[ChatController] sendOrderChatMessage error:", e);
      res.status(500).json({ error: e.message || "Failed to send order message" });
    }
  }

  // ─── Writer Community Chat ────────────────────────────────────────────────
  static async getWriterCommunityMessages(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });

      if (user.role !== 'WRITER' && user.role !== 'DBA') {
        return res.status(403).json({ error: "Access denied. Only Writers and DBAs can access Writer Community Chat." });
      }

      const messages = await (WriterCommunityChatModel as any).find({}).sort({ createdAt: 1 }).limit(300);
      res.json(messages);
    } catch (e: any) {
      console.error("[ChatController] getWriterCommunityMessages error:", e);
      res.status(500).json({ error: e.message || "Failed to load community messages" });
    }
  }

  static async sendWriterCommunityMessage(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });

      if (user.role !== 'WRITER' && user.role !== 'DBA') {
        return res.status(403).json({ error: "Access denied. Only Writers and DBAs can post in Writer Community Chat." });
      }

      const { text, attachments, replyTo } = req.body;

      // Lookup writerId (e.g. SRMW001)
      let writerIdDisplay = user.adminId || user.userId || user.id;
      if (user.role === 'WRITER' && !user.adminId) {
        const dbUser = await UserModel.findOne({ email: user.email } as any);
        if (dbUser && dbUser.adminId) writerIdDisplay = dbUser.adminId;
      }

      const messageId = `wcmsg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const chatMsg = await WriterCommunityChatModel.create({
        id: messageId,
        senderId: user.id || user._id,
        senderName: user.name || 'User',
        senderRole: user.role,
        writerId: writerIdDisplay,
        avatarUrl: user.profilePicture || '',
        text: text || '',
        attachments: attachments || [],
        replyTo: replyTo || undefined,
        readBy: [user.id || user._id],
        createdAt: Date.now()
      });

      // Socket IO notification
      try {
        const io = getIO();
        if (io) {
          io.to("writer_community").emit("new_writer_community_message", chatMsg);
        }
      } catch (err) {
        console.warn("[ChatController] Socket broadcast warning:", err);
      }

      res.status(201).json(chatMsg);
    } catch (e: any) {
      console.error("[ChatController] sendWriterCommunityMessage error:", e);
      res.status(500).json({ error: e.message || "Failed to send community message" });
    }
  }

  static async togglePinMessage(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user || user.role !== 'DBA') {
        return res.status(403).json({ error: "Only DBAs can pin messages" });
      }

      const { messageId } = req.params;
      const msg = await WriterCommunityChatModel.findOne({ id: messageId } as any);
      if (!msg) return res.status(404).json({ error: "Message not found" });

      msg.isPinned = !msg.isPinned;
      msg.pinnedBy = msg.isPinned ? user.name : undefined;
      await msg.save();

      try {
        const io = getIO();
        if (io) {
          io.to("writer_community").emit("message_pinned", { messageId: msg.id, isPinned: msg.isPinned, pinnedBy: msg.pinnedBy });
        }
      } catch (err) {
        console.warn("[ChatController] Socket broadcast warning:", err);
      }

      res.json(msg);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to pin message" });
    }
  }
}
