import { Request, Response } from "express";
import { OrderService } from "../services/order.service";

export class OrderController {
  static async getOrders(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const orders = await OrderService.getOrders(user);
      res.json(orders);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve orders" });
    }
  }

  static async getMyOrders(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) {
        res.status(401).json({ error: "Not authenticated" });
        return;
      }
      console.log(`[GET /api/orders/my-orders] Fetching orders for user ID: ${user.id}, role: ${user.role}`);
      const orders = await OrderService.getOrders(user);
      console.log(`[GET /api/orders/my-orders] Returned ${orders.length} orders for user ID: ${user.id}`);
      res.json(orders);
    } catch (e: any) {
      console.error(`[GET /api/orders/my-orders] Error:`, e);
      res.status(500).json({ error: e.message || "Failed to retrieve orders" });
    }
  }

  static async getOrderById(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.getOrderById(req.params.id as string, user);
      if (!order) return res.status(404).json({ error: "Order not found" });
      res.json(order);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve order" });
    }
  }

  static async createOrder(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const currentUserId = String(user?.userId || user?.id || user?._id);
      console.log(`[POST /api/orders] Placing order. User in request:`, user);
      
      // Inject fallback user identity onto req.body
      const enrichedPayload = {
        ...req.body,
        userId: currentUserId,
        userEmail: user?.email || req.body.userEmail,
        status: req.body.status || 'PENDING_PAYMENT'
      };

      const order = await OrderService.createOrder(enrichedPayload, user);
      console.log(`[POST /api/orders] Order successfully created. ID: ${order.id}, User ID: ${order.userId}, Status: ${order.status}`);
      res.status(201).json(order);
    }  catch (e: any) {
      console.error(`[POST /api/orders] Error creating order:`, e);
      res.status(500).json({ error: e.message || "Failed to create order" });
    }
  }

  static async updateStatus(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { status, remarks, ...extra } = req.body;
      const order = await OrderService.updateStatus(req.params.id as string, status, user, remarks, extra);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to update status" });
    }
  }

  static async writerAccept(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.writerAccept(req.params.id as string, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to accept order" });
    }
  }

  static async writerReject(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { reason } = req.body;
      const order = await OrderService.writerReject(req.params.id as string, user, reason);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to reject order" });
    }
  }

  static async writerComplete(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.writerComplete(req.params.id as string, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to complete order" });
    }
  }

  static async updateOrder(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.updateOrder(req.params.id as string, req.body, user);
      if (order) {
        res.json(order);
      } else {
        res.status(404).json({ error: "Order not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to update order" });
    }
  }

  static async deleteOrder(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const success = await OrderService.deleteOrder(req.params.id as string, user);
      res.json({ success });
    } catch (e: any) {
      const status = e.message?.includes("Can't be deleted after payment verification") ? 403 : 400;
      res.status(status).json({ error: e.message || "Failed to delete order" });
    }
  }

  static async addMessage(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.addMessage(req.params.id as string, req.body, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to send message" });
    }
  }

  static async uploadWorkingFiles(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { workingFiles } = req.body;
      const order = await OrderService.uploadWorkingFiles(req.params.id as string, workingFiles, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to upload working files" });
    }
  }

  static async deliverOrder(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.deliverOrder(req.params.id as string, req.body, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to deliver order" });
    }
  }

  static async requestRevision(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.requestRevision(req.params.id as string, req.body, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to request revision" });
    }
  }

  static async resolveRevision(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.resolveRevision(req.params.id as string, req.params.revId as string, req.body, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to resolve revision" });
    }
  }

  static async confirmReceived(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.confirmReceived(req.params.id as string, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to confirm receipt" });
    }
  }

  static async forceConfirmReceived(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const order = await OrderService.forceConfirmReceived(req.params.id as string, user);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to force confirm receipt" });
    }
  }
}
