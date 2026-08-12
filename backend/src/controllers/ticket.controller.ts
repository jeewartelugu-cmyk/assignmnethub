import { Request, Response } from "express";
import { TicketService } from "../services/ticket.service";
import { SocketManager } from "../socket/socket.manager";

export class TicketController {
  static async getTickets(req: Request, res: Response) {
    try {
      const tickets = await TicketService.getTickets();
      res.json(tickets);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve tickets" });
    }
  }

  static async createTicket(req: Request, res: Response) {
    try {
      const ticket = await TicketService.createTicket(req.body);
      // Real-time: DBA sees new ticket immediately
      try {
        SocketManager.emit('role:dba', 'ticket:created', { ticket });
      } catch (e) {}
      res.status(201).json(ticket);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to create ticket" });
    }
  }

  static async updateTicket(req: Request, res: Response) {
    try {
      const ticket = await TicketService.updateTicket(req.params.id as string, req.body);
      if (ticket) {
        const authUser = (req as any).user;

        // Real-time: emit reply/close to DBA + customer
        try {
          const isClosed = req.body.status === 'CLOSED' || req.body.status === 'RESOLVED';
          const evt = isClosed ? 'ticket:closed' : 'ticket:reply';
          SocketManager.emit('role:dba', evt, { ticket });
          if (ticket.userId) SocketManager.emitToUser(ticket.userId, evt, { ticket });
        } catch (e) {}

        if (authUser && authUser.role === 'DBA') {
          const { NotificationModel } = await import("../models/notification.model");
          const { IdGenerator } = await import("../utils/id.util");
          await (NotificationModel as any).create({
            id: IdGenerator.generate(),
            targetUserId: ticket.userId,
            isGlobal: false,
            title: "Support Reply 💬",
            message: `A DBA has updated or replied to your support ticket regarding: "${ticket.subject || 'Support'}"`,
            isRead: false,
            timestamp: Date.now(),
            type: 'support'
          });
        }
        res.json(ticket);
      } else {
        res.status(404).json({ error: "Ticket not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to update ticket" });
    }
  }
}
