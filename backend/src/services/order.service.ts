import { OrderRepository } from "../repositories/order.repository";
import { OrderStatus, UserRole, Order, OrderTimeline, ChatMessage } from "../../../shared/types";
import { UserRepository } from "../repositories/user.repository";
import { CollegeRepository } from "../repositories/college.repository";
import { NotificationService } from "./notification.service";
import { SalaryService } from "./salary.service";
import { isSameCollege } from "../utils/id.util";
import { deleteFileByUrl } from "../utils/file.util";
import { IdGenerator, OrderIdGenerator } from "../utils/id.util";
import { SocketManager } from "../socket/socket.manager";

/** Helper: emit order events to the right rooms */
function emitOrderEvent(event: 'order:created' | 'order:updated' | 'order:deleted' | 'order:payment_verified', order: any) {
  try {
    const rooms: string[] = [];
    if (order.collegeId) rooms.push(`college:${order.collegeId}`);
    rooms.push('role:dba');
    if (order.userId) rooms.push(`user:${order.userId}`);
    if (order.writerId) rooms.push(`user:${order.writerId}`);
    if (order.currentOwnerId && order.currentOwnerId !== order.writerId) rooms.push(`user:${order.currentOwnerId}`);
    // deduplicate rooms
    const unique = [...new Set(rooms)];
    SocketManager.emit(unique, event, { order });
  } catch (e) {
    console.error('[Socket] Failed to emit order event:', e);
  }
}

const STATUS_PROGRESSION: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.DRAFT]: [OrderStatus.PENDING, OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED],
  [OrderStatus.PENDING]: [OrderStatus.PENDING_PAYMENT, OrderStatus.ORDER_ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.PENDING_PAYMENT]: [OrderStatus.ORDER_ACCEPTED, OrderStatus.REJECTED, OrderStatus.CANCELLED],
  [OrderStatus.ORDER_ACCEPTED]: [OrderStatus.WRITER_ASSIGNED, OrderStatus.IN_PROGRESS],
  [OrderStatus.WRITER_ASSIGNED]: [OrderStatus.IN_PROGRESS],
  [OrderStatus.IN_PROGRESS]: [OrderStatus.COMPLETED],
  [OrderStatus.COMPLETED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [OrderStatus.WAITING_CUSTOMER_CONFIRMATION],
  [OrderStatus.WAITING_CUSTOMER_CONFIRMATION]: [OrderStatus.RECEIVED],
  [OrderStatus.RECEIVED]: [OrderStatus.COMPLETED],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.REJECTED]: []
};

export class OrderService {
  static async getOrders(user: { id: string; _id?: string; userId?: string; role: UserRole; collegeId?: string; email?: string; adminId?: string }) {
    let orders = await OrderRepository.getAll();
    const colleges = await CollegeRepository.getAll();
    
    const roleUpper = String(user.role || '').toUpperCase();

    if (roleUpper === UserRole.CUSTOMER || !user.role || roleUpper === 'USER') {
      const reqUserId = String(user._id || user.id || '').trim();
      const publicUserId = String(user.userId || user.adminId || '').trim();
      const userEmail = (user.email || '').trim().toLowerCase();

      return orders.filter(o => {
        const orderEmail = (o.userEmail || '').trim().toLowerCase();
        const oUserId = String(o.userId || '').trim();
        const oCreatedById = String(o.createdBy || '').trim();

        // 1. Direct ID match against reqUserId or publicUserId
        if (reqUserId && (oUserId === reqUserId || oCreatedById === reqUserId)) return true;
        if (publicUserId && (oUserId === publicUserId || oCreatedById === publicUserId)) return true;

        // 2. Email match (case-insensitive)
        if (userEmail && orderEmail && userEmail === orderEmail) return true;

        return false;
      });
    }
    
    if (roleUpper === UserRole.DBA) {
      if (user.adminId === 'HEAD01' || !user.collegeId) {
        return orders;
      }
      return orders.filter(o => isSameCollege(o.collegeId, user.collegeId, colleges) && !o.currentOwnerId && !o.writerId);
    }
    
    if (roleUpper === UserRole.WRITER) {
      const reqUserId = user._id || user.id;
      return orders.filter(o => {
        const sameCollege = isSameCollege(o.collegeId, user.collegeId, colleges);
        if (!sameCollege) return false;
        
        // Writer owns the order or customer created it
        if (o.currentOwnerId === reqUserId || o.writerId === reqUserId || o.userId === reqUserId) return true;
        
        // Assigned to another writer
        if (o.currentOwnerId && o.currentOwnerId !== reqUserId) return false;
        if (o.writerId && o.writerId !== reqUserId) return false;
        
        // Unassigned pool orders (PENDING_PAYMENT, ORDER_ACCEPTED)
        const isSRM = isSameCollege(o.collegeId, '1', colleges);
        const isPoolStatus = isSRM 
          ? (o.status === OrderStatus.ORDER_ACCEPTED)
          : (o.status === OrderStatus.ORDER_ACCEPTED || o.status === OrderStatus.PENDING_PAYMENT);
        
        const notRejected = !o.rejectedBy?.includes(reqUserId);

        return isPoolStatus && notRejected;
      });
    }
    
    return orders;
  }

  static async getOrderById(id: string, user: { id: string; _id?: string; role: UserRole; collegeId?: string; email?: string }) {
    const order = await OrderRepository.findById(id);
    if (!order) return null;
    const colleges = await CollegeRepository.getAll();
    
    const roleUpper = String(user.role || '').toUpperCase();
    if (roleUpper === UserRole.CUSTOMER || roleUpper === 'USER') {
      const reqUserId = String(user._id || user.id);
      const userEmail = (user.email || '').trim().toLowerCase();
      const orderEmail = (order.userEmail || '').trim().toLowerCase();
      if (String(order.userId) !== reqUserId && (!userEmail || orderEmail !== userEmail)) return null;
    }
    if (roleUpper === UserRole.WRITER && !isSameCollege(order.collegeId, user.collegeId, colleges)) return null;
    
    return order;
  }

  static async createOrder(orderData: Partial<Order>, user: { id: string; _id?: string; name?: string; email?: string; collegeId?: string }) {
    // IMPORTANT: user.id / user._id are already the normalized, canonical Mongo ID
    // resolved by auth.middleware.ts for this exact request. Always use it directly
    // as the order's owning userId so that GET /my-orders (which filters by this
    // same authenticated ID) reliably finds the order. Do NOT re-derive it from a
    // second UserRepository lookup — that lookup can (in edge cases: stale cache,
    // re-registration, differing lookup fields) resolve to a different ID and
    // silently orphan the order from the customer's "My Orders" view.
    const reqUserId = String(user._id || user.id);
    const dbUser = await UserRepository.findById(reqUserId) || await UserRepository.findByLogin(reqUserId || user.email || '');
    const userId = reqUserId;
    const finalUserName = dbUser?.name || user.name || orderData.userName || "Customer";
    const finalUserEmail = (dbUser?.email || user.email || orderData.userEmail || "").trim().toLowerCase();
    const finalUserPhone = dbUser?.phone || dbUser?.mobile || orderData.userPhone || "";

    const colleges = await CollegeRepository.getAll();
    const requestedCollege = orderData.collegeId || dbUser?.collegeId || user.collegeId || '1';
    const matchedCollegeObj = colleges.find((c: any) => isSameCollege(requestedCollege, c.id, colleges));
    const finalCollegeId = matchedCollegeObj?.id || requestedCollege;
    const finalCollegeName = matchedCollegeObj?.name || orderData.collegeName || dbUser?.collegeName || "SRM University AP";

    // Snapshot the economics configuration from MongoDB settings collection
    let writerPercentage = 70;
    let dbaPercentage = 30;
    try {
      const { SettingsModel } = await import("../models/settings.model");
      const settings = await (SettingsModel as any).findOne({ key: 'global_settings' }).lean() as any;
      if (settings && settings.economics) {
        if (typeof settings.economics.writerShare === 'number') {
          writerPercentage = settings.economics.writerShare;
        }
        if (typeof settings.economics.dbaShare === 'number') {
          dbaPercentage = settings.economics.dbaShare;
        }
      }
    } catch (e) {
      console.error("[OrderService] Error fetching economics settings during order creation:", e);
    }

    const totalAmt = typeof orderData.totalAmount === 'number' 
      ? orderData.totalAmount 
      : (typeof orderData.amount === 'number' ? orderData.amount : 0);

    const writerEarnings = Math.round((totalAmt * writerPercentage) / 100);
    const dbaEarnings = totalAmt - writerEarnings;

    // College-wise sequential Order ID (e.g. SRM001, VIT001, ...), generated atomically
    // so concurrent orders from the same college never collide.
    const { orderId: generatedOrderId, collegePrefix, orderSequence } = await OrderIdGenerator.generateOrderId(
      finalCollegeId,
      matchedCollegeObj || { name: finalCollegeName }
    );

    const newOrder: Partial<Order> = {
      ...orderData,
      id: generatedOrderId,
      orderId: generatedOrderId,
      collegePrefix,
      orderSequence,
      userId: userId,
      userName: finalUserName,
      userEmail: finalUserEmail,
      userPhone: finalUserPhone,
      collegeId: finalCollegeId,
      collegeName: finalCollegeName,
      status: orderData.status || OrderStatus.PENDING_PAYMENT,
      createdAt: orderData.createdAt || Date.now(),
      // Store calculated earnings and percentages used at time of creation
      totalAmount: totalAmt,
      writerPercentage,
      dbaPercentage,
      writerShare: writerPercentage,
      dbaShare: dbaPercentage,
      writerEarnings,
      dbaEarnings,
      salaryStatus: 'UNPAID',
      timeline: orderData.timeline || [{
        status: orderData.status || OrderStatus.PENDING_PAYMENT,
        updatedBy: finalUserName,
        updatedById: userId,
        timestamp: Date.now(),
        remarks: 'Order created'
      }],
      rejectedBy: orderData.rejectedBy || []
    };

    console.log('[Order Creation Validation]');
    console.log('req.user._id:', userId);
    console.log('saved order.userId:', userId, 'collegeId:', finalCollegeId);

    const createdOrder = await OrderRepository.create(newOrder);
    if (!createdOrder) throw new Error("Failed to create order in MongoDB");

    try {
      const { AuditLogModel } = await import("../models/system.model");
      await (AuditLogModel as any).create([{
        id: IdGenerator.generate(),
        action: 'ORDER_CREATED',
        adminId: userId,
        adminName: finalUserName,
        timestamp: Date.now(),
        details: `Order #${createdOrder.id} created by customer ${finalUserName}.`
      }]);
    } catch(err) {
      console.error("Audit log failed for order creation:", err);
    }

    // Real-time: broadcast new order to college + DBA rooms
    emitOrderEvent('order:created', createdOrder);

    return createdOrder;
  }

  static async updateStatus(id: string, newStatus: OrderStatus, user: { id: string; name: string; role: UserRole; collegeId?: string }, remarks?: string, extra?: Partial<Order>) {
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");

    const flow = [
      OrderStatus.DRAFT, OrderStatus.PENDING, OrderStatus.PENDING_PAYMENT, 
      OrderStatus.ORDER_ACCEPTED, OrderStatus.WRITER_ASSIGNED, OrderStatus.IN_PROGRESS, 
      OrderStatus.COMPLETED, OrderStatus.DELIVERED
    ];
    const currentIndex = flow.indexOf(order.status);
    const targetIndex = flow.indexOf(newStatus);
    if (newStatus !== OrderStatus.CANCELLED && newStatus !== OrderStatus.REJECTED) {
      if (currentIndex !== -1 && targetIndex !== -1 && targetIndex < currentIndex) {
        throw new Error(`Invalid status transition from ${order.status} to ${newStatus} (No rollbacks)`);
      }
    }

    const colleges = await CollegeRepository.getAll();
    // Authorization checks
    if (user.role === UserRole.DBA) {
      if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId, colleges)) {

        throw new Error("DBA can only modify orders belonging to their own college");
      }
      if (order.currentOwnerId && order.currentOwnerId !== user.id) {
        throw new Error("Cannot modify order owned by a Writer");
      }
    } else if (user.role === UserRole.WRITER) {
      if (!isSameCollege(order.collegeId, user.collegeId, colleges)) {
        throw new Error("Unauthorized for cross-college order");
      }
      if (newStatus !== OrderStatus.CANCELLED && order.currentOwnerId !== user.id) {
        throw new Error("You do not own this order");
      }
    } else if (user.role === UserRole.CUSTOMER) {
      if (newStatus !== OrderStatus.CANCELLED && newStatus !== OrderStatus.PENDING_PAYMENT) {
         throw new Error("Customers can only cancel or submit payment");
      }
    }

    // Validation
    if (newStatus === OrderStatus.CANCELLED) {
      if (order.paymentProofUrl && user.role === UserRole.CUSTOMER) {
         throw new Error("Cannot cancel after payment proof is uploaded");
      }
    }

    
    
    if (newStatus === OrderStatus.DELIVERED) {
       if (order.status !== OrderStatus.COMPLETED) {
         throw new Error("Order must be COMPLETED before it can be DELIVERED");
       }
       // Both DBA and Writer can deliver, depending on ownership
    }
    
    if (newStatus === OrderStatus.REJECTED) {
       if (!remarks) throw new Error("Rejection reason is mandatory");
    }

    let updatePayload: Partial<Order> = { ...extra, status: newStatus };
    
    if (extra?.writerId) {
       updatePayload.currentOwnerId = extra.writerId;
       updatePayload.writerCollegeId = order.collegeId;
       updatePayload.reassignmentHistory = [
           ...(order.reassignmentHistory || []),
           { fromWriterId: order.currentOwnerId, toWriterId: extra.writerId, reassignedAt: Date.now() }
       ];
       updatePayload.ownershipHistory = [
           ...(order.ownershipHistory || []),
           { ownerId: extra.writerId, assignedAt: Date.now() }
       ];
    }
    if (newStatus === OrderStatus.ORDER_ACCEPTED && user.role === UserRole.WRITER && order.status === OrderStatus.PENDING_PAYMENT) {
       updatePayload.paymentVerification = {
           verifiedBy: user.id,
           verifiedAt: Date.now(),
           isValid: true
       };
    } else if (newStatus === OrderStatus.REJECTED && user.role === UserRole.WRITER && order.status === OrderStatus.PENDING_PAYMENT) {
       updatePayload.paymentVerification = {
           verifiedBy: user.id,
           verifiedAt: Date.now(),
           isValid: false,
           reason: remarks
       };
       // If writer rejects payment, owner is cleared so someone else handles it, or it goes to cancelled.
       // Let's clear owner so customer can re-upload or DBA can review
       updatePayload.currentOwnerId = undefined;
       updatePayload.writerId = undefined;
    }

    const timelineEntry: OrderTimeline = {
      status: newStatus,
      updatedBy: user.name,
      updatedById: user.id,
      timestamp: Date.now(),
      remarks
    };

    if (newStatus === OrderStatus.CANCELLED) {
      await NotificationService.createNotification({
        title: `Order Cancelled: ${order.id}`,
        message: `Your order has been cancelled. Reason: ${remarks || 'Not provided'}`,
        targetUserId: order.userId,
        type: 'order'
      });
    }

    // Notify writer if assigned
    if (extra?.writerId) {
      const { NotificationModel } = await import("../models/notification.model");
      await (NotificationModel as any).create([{
        id: IdGenerator.generate(),
        targetUserId: extra.writerId,
        isGlobal: false,
        title: "Order Assigned 📬",
        message: `You have been assigned order #${order.id}. Please review and accept it.`,
        isRead: false,
        timestamp: Date.now(),
        type: 'order'
      }]);
    }

    // Notify customer if payment is verified
    if ((newStatus === OrderStatus.ORDER_ACCEPTED || newStatus === OrderStatus.IN_PROGRESS) && order.status === OrderStatus.PENDING_PAYMENT) {
      const { NotificationModel } = await import("../models/notification.model");
      await (NotificationModel as any).create([{
        id: IdGenerator.generate(),
        targetUserId: order.userId,
        isGlobal: false,
        title: "Payment Verified ✅",
        message: `Your payment verification for order #${order.id} is successful. Your order is now accepted!`,
        isRead: false,
        timestamp: Date.now(),
        type: 'order'
      }]);
    }

    const updated = await OrderRepository.update(id, {
      ...updatePayload,
      timeline: [...(order.timeline || []), timelineEntry]
    });

    if (!updated) throw new Error("Failed to update order status in MongoDB");

    // Write Audit Log
    const { AuditLogModel } = await import("../models/system.model");
    await (AuditLogModel as any).create([{
      id: IdGenerator.generate(),
      action: newStatus === OrderStatus.ORDER_ACCEPTED ? 'PAYMENT_VERIFIED' : 'ORDER_STATUS_UPDATED',
      adminId: user.id,
      adminName: user.name,
      timestamp: Date.now(),
      details: `Order #${id} status changed from ${order.status} to ${newStatus} by ${user.name}.`
    }]);

    // Real-time: broadcast order update
    const socketEvent = newStatus === OrderStatus.ORDER_ACCEPTED ? 'order:payment_verified' : 'order:updated';
    emitOrderEvent(socketEvent, updated);

    return updated;
  }

  static async writerAccept(id: string, user: { id: string; name: string; role: UserRole; collegeId?: string }) {
    if (user.role !== UserRole.WRITER && user.role !== UserRole.DBA) throw new Error("Unauthorized");
    
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    if (!isSameCollege(order.collegeId, user.collegeId, await CollegeRepository.getAll())) throw new Error("Cannot accept orders from other colleges");
    
    if (order.currentOwnerId || order.writerId) {
      throw new Error("Order has already been assigned");
    }

    if (isSameCollege(order.collegeId, '1', await CollegeRepository.getAll())) { // SRM
      if (order.status !== OrderStatus.ORDER_ACCEPTED) {
        throw new Error("Order not verified yet");
      }
    } else { // Other colleges
      if (order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.ORDER_ACCEPTED) {
        throw new Error("Order is not available for acceptance");
      }
    }

    const timelineEntry: OrderTimeline = {
      status: order.status === OrderStatus.ORDER_ACCEPTED ? OrderStatus.IN_PROGRESS : order.status,
      updatedBy: user.name,
      updatedById: user.id,
      timestamp: Date.now(),
      remarks: `${user.role} accepted the order and took ownership`
    };

    // Current owner logic
    const historyEntry = { ownerId: user.id, assignedAt: Date.now() };

    const updated = await OrderRepository.update(id, {
      status: order.status === OrderStatus.ORDER_ACCEPTED ? OrderStatus.IN_PROGRESS : order.status,
      writerId: user.id,
      currentOwnerId: user.id,
      writerCollegeId: user.collegeId,
      acceptanceTime: Date.now(),
      ownershipHistory: [...(order.ownershipHistory || []), historyEntry],
      timeline: [...(order.timeline || []), timelineEntry]
    });

    if (!updated) throw new Error("Failed to accept order in MongoDB");

    // Notifications
    const { NotificationModel } = await import("../models/notification.model");
    const { AuditLogModel } = await import("../models/system.model");

    await (NotificationModel as any).create([
      {
        id: IdGenerator.generate(),
        targetUserId: order.userId,
        isGlobal: false,
        title: "Order Accepted ✏️",
        message: `Your order #${order.id} has been accepted by writer ${user.name} and is now in progress.`,
        isRead: false,
        timestamp: Date.now(),
        type: 'order'
      },
      {
        id: IdGenerator.generate(),
        targetUserId: 'HEAD01',
        isGlobal: false,
        title: "Order Accepted ✏️",
        message: `Writer ${user.name} has accepted order #${order.id}.`,
        isRead: false,
        timestamp: Date.now(),
        type: 'order'
      }
    ]);

    // Audit Log
    await (AuditLogModel as any).create([{
      id: IdGenerator.generate(),
      action: 'ORDER_ACCEPTED',
      adminId: user.id,
      adminName: user.name,
      timestamp: Date.now(),
      details: `Order #${id} accepted by writer ${user.name}.`
    }]);

    // Real-time: notify customer + college + DBA that writer accepted
    emitOrderEvent('order:updated', updated);

    return updated;
  }

  static async writerReject(id: string, user: { id: string; name: string; role: UserRole; collegeId?: string }, reason?: string) {
    if (user.role !== UserRole.WRITER) throw new Error("Unauthorized");
    
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    
    // Distinguish between rejecting from POOL vs LEAVING an owned order
    if (order.currentOwnerId === user.id) {
       if (!reason) throw new Error("Reason is mandatory for leaving an order");
       
       // Writer is LEAVING the order
       let updatedHistory = [...(order.ownershipHistory || [])];
       if (updatedHistory.length > 0) {
           updatedHistory[updatedHistory.length - 1].leftAt = Date.now();
           updatedHistory[updatedHistory.length - 1].leaveReason = reason;
       }
       
       const timelineEntry: OrderTimeline = {
         status: order.status,
         updatedBy: user.name,
         updatedById: user.id,
         timestamp: Date.now(),
         remarks: `Writer left the order: ${reason}`
       };

       return OrderRepository.update(id, {
         currentOwnerId: undefined, // returns to pool
         writerId: undefined,
         leaveReason: reason,
         ownershipHistory: updatedHistory,
         rejectedBy: [...(order.rejectedBy || []), user.id],
         timeline: [...(order.timeline || []), timelineEntry]
       });
    } else {
       // Rejecting from pool
       if (order.status !== OrderStatus.ORDER_ACCEPTED && order.status !== OrderStatus.PENDING_PAYMENT) {
         throw new Error("Order cannot be rejected at this stage");
       }
       const rejectedBy = [...(order.rejectedBy || []), user.id];
       return OrderRepository.update(id, { rejectedBy });
    }
  }

  static async writerComplete(id: string, user: { id: string; name: string; role: UserRole; collegeId?: string }) {
    if (user.role !== UserRole.WRITER) throw new Error("Only writers can complete assignments");
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    if (order.currentOwnerId !== user.id) throw new Error("You do not own this order");
    if (order.status !== OrderStatus.IN_PROGRESS) throw new Error("Order must be In Progress to complete");
    
    const timelineEntry: OrderTimeline = {
      status: OrderStatus.COMPLETED,
      updatedBy: user.name,
      updatedById: user.id,
      timestamp: Date.now(),
      remarks: 'Writer marked order as completed'
    };
    
    const updated = await OrderRepository.update(id, {
      status: OrderStatus.COMPLETED,
      salaryStatus: 'PENDING',
      timeline: [...(order.timeline || []), timelineEntry]
    });

    if (!updated) throw new Error("Failed to persist completed order status in MongoDB");
    
    // Trigger salary calculation
    await SalaryService.onOrderCompleted(id);

    // Create notifications for customer and DBA
    const { NotificationModel } = await import("../models/notification.model");
    const { AuditLogModel } = await import("../models/system.model");

    await (NotificationModel as any).create([
      {
        id: IdGenerator.generate(),
        targetUserId: order.userId,
        isGlobal: false,
        title: "Order Completed 🎓",
        message: `Your order #${order.id} has been marked as completed by the writer.`,
        isRead: false,
        timestamp: Date.now(),
        type: 'order'
      },
      {
        id: IdGenerator.generate(),
        targetUserId: 'HEAD01',
        isGlobal: false,
        title: "Order Completed 🎓",
        message: `Writer ${user.name} has marked order #${order.id} as completed. Pending salary is now registered.`,
        isRead: false,
        timestamp: Date.now(),
        type: 'order'
      }
    ]);

    // Create Audit Log
    await (AuditLogModel as any).create([{
      id: IdGenerator.generate(),
      action: 'ORDER_COMPLETED',
      adminId: user.id,
      adminName: user.name,
      timestamp: Date.now(),
      details: `Order #${id} marked as completed by writer ${user.name}.`
    }]);
    
    return updated;
  }

  static async updateOrder(id: string, updateData: any, user: { id: string; name: string; role: UserRole; collegeId?: string }) {
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    
    if (user.role === UserRole.DBA) {
      if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId, await CollegeRepository.getAll())) {
        throw new Error("DBA can only modify orders belonging to their own college");
      }
      if (order.currentOwnerId && order.currentOwnerId !== user.id) {
        throw new Error("Cannot modify order owned by a Writer");
      }
    } else if (user.role === UserRole.WRITER) {
      if (order.currentOwnerId !== user.id) {
        throw new Error("Unauthorized to modify this order");
      }
    }
    
    return OrderRepository.update(id, updateData);
  }

  static async deleteOrder(id: string, user: { id: string; role: UserRole; name?: string; collegeId?: string }) {
    const order = await OrderRepository.findById(id);
    if (!order) {
      throw new Error("Order not found");
    }

    // Verify order is not active
    const activeStatuses = [OrderStatus.IN_PROGRESS, OrderStatus.COMPLETED, OrderStatus.DELIVERED];
    if (activeStatuses.includes(order.status)) {
      throw new Error("Cannot delete active orders. Cancel or complete the order first.");
    }

    if (user.role === UserRole.CUSTOMER) {
      const dbUser = await UserRepository.findById(user.id);
      const userEmail = dbUser?.email || '';
      if (order.userId !== user.id && (!userEmail || !order.userEmail || order.userEmail.toLowerCase() !== userEmail.toLowerCase())) {
        throw new Error("Unauthorized: You do not own this order");
      }
      if (
        order.status !== OrderStatus.DRAFT &&
        order.status !== OrderStatus.PENDING &&
        order.status !== OrderStatus.PENDING_PAYMENT
      ) {
        throw new Error("Can't be deleted after payment verification.");
      }
    } else if (user.role === UserRole.DBA) {
       if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId, await CollegeRepository.getAll())) {
           throw new Error("Unauthorized");
       }
    } else {
       throw new Error("Unauthorized to delete order");
    }

    // Delete related files from disk
    const filesToDelete = [
      ...(order.files || []),
      ...(order.workingFiles || []),
      ...(order.completedFiles || []),
      order.paymentProof
    ].filter(Boolean);

    for (const url of filesToDelete) {
      await deleteFileByUrl(url);
    }

    // Remove related notifications or references
    try {
      const { NotificationModel } = await import("../models/notification.model");
      await (NotificationModel as any).deleteMany({
        $or: [
          { orderId: id },
          { message: { $regex: id } }
        ]
      });
    } catch (err) {
      console.error("[OrderService] Failed to delete related notifications:", err);
    }

    // Write audit log entry
    try {
      const { AuditLogModel } = await import("../models/system.model");
      await (AuditLogModel as any).create([{
        id: IdGenerator.generate(),
        action: 'ORDER_DELETED',
        adminId: user.id,
        adminName: user.name || "System",
        timestamp: Date.now(),
        details: `Order #${id} deleted permanently by ${user.role} (${user.name || "unnamed"}). Files deleted: ${filesToDelete.length}`
      }]);
    } catch(err) {
      console.error("Audit log failed for order deletion:", err);
    }

    return OrderRepository.delete(id);
  }

  static async addMessage(id: string, messageData: { text: string; attachmentUrl?: string; attachmentName?: string }, user: { id: string; name: string; role: UserRole; collegeId?: string }) {
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");

    if (user.role === UserRole.CUSTOMER) {
       const userEmail = ((user as any).email || '').trim().toLowerCase();
       const orderEmail = (order.userEmail || '').trim().toLowerCase();
       if (order.userId !== user.id && (!userEmail || orderEmail !== userEmail)) throw new Error("Unauthorized");
    }
    if (user.role === UserRole.WRITER && order.currentOwnerId !== user.id) throw new Error("Unauthorized");

    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      text: messageData.text,
      timestamp: Date.now(),
      attachmentUrl: messageData.attachmentUrl,
      attachmentName: messageData.attachmentName,
      read: false
    };

    const messages = [...(order.messages || []), newMessage];
    const activityLog = {
      id: Math.random().toString(36).substr(2, 9),
      action: 'MESSAGE_SENT',
      previousStatus: order.status,
      newStatus: order.status,
      performedBy: user.name,
      userRole: user.role,
      timestamp: Date.now(),
      remarks: `New message from ${user.name}`
    };
    const activityLogs = [...(order.activityLogs || []), activityLog];

    if (user.role === UserRole.CUSTOMER && order.currentOwnerId) {
      await NotificationService.createNotification({
        title: `New Message on Order ${order.id}`,
        message: `${user.name} sent a message regarding order ${order.id}`,
        targetUserId: order.currentOwnerId,
        type: 'order'
      });
    } else if (user.role === UserRole.WRITER && order.userId) {
      await NotificationService.createNotification({
        title: `New Message from Writer on Order ${order.id}`,
        message: `Your writer sent a message regarding order ${order.id}`,
        targetUserId: order.userId,
        type: 'order'
      });
    }

    return OrderRepository.update(id, { messages, activityLogs });
  }

  static async uploadWorkingFiles(id: string, workingFiles: string[], user: { id: string; name: string; role: UserRole }) {
    if (user.role !== UserRole.WRITER) throw new Error("Only writers can upload working files");
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    if (order.currentOwnerId !== user.id) throw new Error("You do not own this order");

    const activityLog = {
      id: Math.random().toString(36).substr(2, 9),
      action: 'WORKING_FILES_UPLOADED',
      previousStatus: order.status,
      newStatus: order.status,
      performedBy: user.name,
      userRole: user.role,
      timestamp: Date.now(),
remarks: `Writer uploaded working files`
    };

    return OrderRepository.update(id, {
      workingFiles: [...(order.workingFiles || []), ...workingFiles],
      activityLogs: [...(order.activityLogs || []), activityLog]
    });
  }

  static async deliverOrder(id: string, deliveryData: { completedFiles: string[]; proofFiles?: string[]; proofImages?: string[]; deliveryNotes?: string }, user: { id: string; name: string; role: UserRole }) {
    // Allow both Writer and DBA to deliver (DBA when no writer assigned)
    if (![UserRole.WRITER, UserRole.DBA].includes(user.role)) {
      throw new Error('Only writers or DBA can deliver assignments');
    }
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error('Order not found');

    // Ownership validation: Writer must own, DBA can deliver if no writer assigned
    if (user.role === UserRole.WRITER && order.currentOwnerId !== user.id) {
      throw new Error('You do not own this order');
    }
    if (user.role === UserRole.DBA && order.writerId && order.currentOwnerId) {
      // Writer already assigned, DBA should not intervene
      throw new Error('Order is assigned to a writer; DBA cannot deliver');
    }

    if (![OrderStatus.IN_PROGRESS, OrderStatus.COMPLETED].includes(order.status)) {
      throw new Error('Order must be In Progress or Completed to deliver');
    }

    // Record delivery proof and final assignment files
    const deliveryEntry = {
      deliveredAt: Date.now(),
      completedFiles: deliveryData.completedFiles,
      proofFiles: deliveryData.proofFiles || [],
      proofImages: deliveryData.proofImages || [],
      notes: deliveryData.deliveryNotes || '',
      deliveredBy: user.name,
      deliveredById: user.id
    };

    const timelineEntry: OrderTimeline = {
      status: OrderStatus.DELIVERED,
      updatedBy: user.name,
      updatedById: user.id,
      timestamp: Date.now(),
      remarks: 'Delivery submitted'
    };

    const activityLog = {
      id: Math.random().toString(36).substr(2, 9),
      action: 'ORDER_DELIVERED',
      previousStatus: order.status,
      newStatus: OrderStatus.DELIVERED,
      performedBy: user.name,
      userRole: user.role,
      timestamp: Date.now(),
      remarks: 'Delivery proof uploaded'
    };

    // Update fields: set status to DELIVERED then immediately to WAITING_CUSTOMER_CONFIRMATION
    const updated = await OrderRepository.update(id, {
      status: OrderStatus.WAITING_CUSTOMER_CONFIRMATION,
      completedFiles: [...(order.completedFiles || []), ...deliveryData.completedFiles],
      proofFiles: [...(order.proofFiles || []), ...(deliveryData.proofFiles || [])],
      proofImages: [...(order.proofImages || []), ...(deliveryData.proofImages || [])],
      deliveryNotes: deliveryData.deliveryNotes || order.deliveryNotes,
      deliveryTime: Date.now(),
      deliveryHistory: [...(order.deliveryHistory || []), deliveryEntry],
      completedByRole: user.role,
      completedById: user.id,
      timeline: [...(order.timeline || []), timelineEntry],
      activityLogs: [...(order.activityLogs || []), activityLog]
    });

    // Notify customer about delivery
    await NotificationService.createNotification({
      title: `Order Delivered: ${order.id}`,
      message: `Your assignment has been delivered. Please review and confirm receipt.`,
      targetUserId: order.userId,
      type: 'order'
    });

    return updated;
  }

  static async confirmReceived(id: string, user: { id: string; name: string; role: UserRole; ip?: string; device?: string }) {
    if (user.role !== UserRole.CUSTOMER) throw new Error('Only customers can confirm receipt');
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error('Order not found');
    if (order.status !== OrderStatus.WAITING_CUSTOMER_CONFIRMATION && order.status !== OrderStatus.DELIVERED) {
      throw new Error('Order is not awaiting customer confirmation');
    }
    if (order.customerConfirmed) {
      throw new Error('You have already confirmed receipt');
    }
    if (order.salaryReleased) {
      throw new Error('Salary already released');
    }

    const timelineEntry: OrderTimeline = {
      status: OrderStatus.RECEIVED,
      updatedBy: user.name,
      updatedById: user.id,
      timestamp: Date.now(),
      remarks: 'Customer confirmed receipt'
    };

    // Update order fields
    const updates: any = {
      status: OrderStatus.RECEIVED,
      customerConfirmed: true,
      customerConfirmedAt: Date.now(),
      customerConfirmedBy: user.name,
      receivedIP: user.ip || '',
      receivedDevice: user.device || '',
      timeline: [...(order.timeline || []), timelineEntry]
    };

    // If completedByRole is WRITER, release salary; else DBA gets revenue (no salary release)
    if (order.completedByRole === 'WRITER') {
      updates.salaryReleased = true;
      updates.salaryReleasedAt = Date.now();
      // Trigger salary payout
      await SalaryService.onOrderCompleted(id);
    }

    // Transition to COMPLETED
    updates.status = OrderStatus.COMPLETED;
    updates.completedAt = Date.now();

    const updated = await OrderRepository.update(id, updates);

    // Notify relevant parties
    await NotificationService.createNotification({
      title: `Order Completed: ${order.id}`,
      message: `Order has been marked as completed after customer confirmation.`,
      targetUserId: order.writerId || order.currentOwnerId,
      type: 'order'
    });

    return updated;
  }

  static async forceConfirmReceived(id: string, user: { id: string; name: string; role: UserRole }) {
    if (user.role !== UserRole.DBA) throw new Error('Only DBA can force confirm receipt');
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error('Order not found');
    if (order.status !== OrderStatus.WAITING_CUSTOMER_CONFIRMATION) {
      throw new Error('Order is not in waiting confirmation state');
    }
    // Same logic as confirmReceived but without customer checks
    const updates: any = {
      status: OrderStatus.RECEIVED,
      customerConfirmed: true,
      customerConfirmedAt: Date.now(),
      customerConfirmedBy: user.name,
      timeline: [...(order.timeline || []), {
        status: OrderStatus.RECEIVED,
        updatedBy: user.name,
        updatedById: user.id,
        timestamp: Date.now(),
        remarks: 'DBA forced receipt confirmation'
      }]
    };
    if (order.completedByRole === 'WRITER') {
      updates.salaryReleased = true;
      updates.salaryReleasedAt = Date.now();
      await SalaryService.onOrderCompleted(id);
    }
    updates.status = OrderStatus.COMPLETED;
    updates.completedAt = Date.now();
    const updated = await OrderRepository.update(id, updates);
    // Notify stakeholders
    await NotificationService.createNotification({
      title: `Order Completed (Forced): ${order.id}`,
      message: `DBA forced order completion after no customer response.`,
      targetUserId: order.writerId || order.currentOwnerId,
      type: 'order'
    });
    return updated;
  }

  static async requestRevision(id: string, revisionData: { reason: string; files?: string[] }, user: { id: string; name: string; role: UserRole }) {
    if (user.role !== UserRole.CUSTOMER) throw new Error("Only customers can request revisions");
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    const userEmail = ((user as any).email || '').trim().toLowerCase();
    const orderEmail = (order.userEmail || '').trim().toLowerCase();
    if (order.userId !== user.id && (!userEmail || orderEmail !== userEmail)) throw new Error("Unauthorized");
    if (order.status !== OrderStatus.DELIVERED && order.status !== OrderStatus.COMPLETED) {
      throw new Error("Can only request revision for completed or delivered orders");
    }

    const newRevision = {
      id: Math.random().toString(36).substr(2, 9),
      reason: revisionData.reason,
      requestedBy: user.name,
      requestedById: user.id,
      requestedAt: Date.now(),
      status: 'PENDING' as const,
      files: revisionData.files || []
    };

    const timelineEntry: OrderTimeline = {
      status: order.status,
      updatedBy: user.name,
      updatedById: user.id,
      timestamp: Date.now(),
      remarks: `Revision requested: ${revisionData.reason}`
    };

    const activityLog = {
      id: Math.random().toString(36).substr(2, 9),
      action: 'REVISION_REQUESTED',
      previousStatus: order.status,
      newStatus: order.status,
      performedBy: user.name,
      userRole: user.role,
      timestamp: Date.now(),
      remarks: `Revision requested: ${revisionData.reason}`
    };

    if (order.currentOwnerId) {
      await NotificationService.createNotification({
        title: `Revision Requested on Order ${order.id}`,
        message: `Customer requested a revision: ${revisionData.reason}`,
        targetUserId: order.currentOwnerId,
        type: 'order'
      });
    }

    const updated = await OrderRepository.update(id, {
      status: OrderStatus.IN_PROGRESS,
      revisions: [...(order.revisions || []), newRevision],
      timeline: [...(order.timeline || []), timelineEntry],
      activityLogs: [...(order.activityLogs || []), activityLog]
    });

    // Real-time: notify writer of revision
    if (updated) emitOrderEvent('order:updated', updated);

    return updated;
  }

  static async resolveRevision(id: string, revId: string, resolutionData: { files?: string[]; notes?: string }, user: { id: string; name: string; role: UserRole }) {
    if (user.role !== UserRole.WRITER) throw new Error("Only writers can resolve revisions");
    const order = await OrderRepository.findById(id);
    if (!order) throw new Error("Order not found");
    if (order.currentOwnerId !== user.id) throw new Error("Unauthorized");

    const revisions = (order.revisions || []).map(rev => {
      if (rev.id === revId) {
        return {
          ...rev,
          status: 'RESOLVED' as const,
          resolvedAt: Date.now(),
          files: resolutionData.files ? [...(rev.files || []), ...resolutionData.files] : rev.files,
          resolutionNotes: resolutionData.notes
        };
      }
      return rev;
    });

    const activityLog = {
      id: Math.random().toString(36).substr(2, 9),
      action: 'REVISION_RESOLVED',
      previousStatus: order.status,
      newStatus: order.status,
      performedBy: user.name,
      userRole: user.role,
      timestamp: Date.now(),
      remarks: `Writer resolved revision`
    };

    await NotificationService.createNotification({
      title: `Revision Resolved on Order ${order.id}`,
      message: `Writer has resolved the revision for order ${order.id}`,
      targetUserId: order.userId,
      type: 'order'
    });

    const updated = await OrderRepository.update(id, {
      status: OrderStatus.COMPLETED,
      revisions,
      activityLogs: [...(order.activityLogs || []), activityLog]
    });

    // Trigger salary calculation
    await SalaryService.onOrderCompleted(id);

    // Real-time: notify customer that revision is resolved
    if (updated) emitOrderEvent('order:updated', updated);

    return updated;
  }
}
