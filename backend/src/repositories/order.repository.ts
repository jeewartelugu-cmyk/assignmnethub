import { OrderModel } from "../models/order.model";

export class OrderRepository {
  static async getAll() {
    try {
      return await (OrderModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[OrderRepository] MongoDB Error in getAll:", e);
      throw e;
    }
  }

  static async findById(id: string) {
    try {
      return await (OrderModel as any).findOne({ id }).lean();
    } catch (e: any) {
      console.error("[OrderRepository] MongoDB Error in findById:", e);
      throw e;
    }
  }

  static async create(order: any) {
    const newOrderData = { 
      ...order, 
      statusHistory: order.statusHistory || [{ status: order.status, timestamp: Date.now() }] 
    };
    try {
      const orderDoc = await (OrderModel as any).create(newOrderData);
      if (!orderDoc) throw new Error("[OrderRepository] Failed to create order in MongoDB");
      return orderDoc.toObject ? orderDoc.toObject() : orderDoc;
    } catch (e: any) {
      console.error("[OrderRepository] MongoDB Error in create:", e);
      throw e;
    }
  }

  static async update(id: string, updates: any) {
    try {
      const existing = await (OrderModel as any).findOne({ id }).lean();
      if (existing) {
        const oldStatus = (existing as any).status;
        const newStatus = updates.status;
        let statusHistory = (existing as any).statusHistory || [];
        if (newStatus && newStatus !== oldStatus) {
          statusHistory.push({ status: newStatus, timestamp: Date.now() });
          updates.statusHistory = statusHistory;
        }
        const updated = await (OrderModel as any).findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after' }).lean();
        if (!updated) throw new Error(`[OrderRepository] Failed to update order with ID ${id}`);
        return updated;
      }
      return null;
    } catch (e: any) {
      console.error("[OrderRepository] MongoDB Error in update:", e);
      throw e;
    }
  }

  static async delete(id: string) {
    try {
      const res = await (OrderModel as any).deleteOne({ id });
      if (!res.acknowledged) throw new Error("[OrderRepository] Order deletion was not acknowledged by MongoDB");
      return res.deletedCount > 0;
    } catch (e: any) {
      console.error("[OrderRepository] MongoDB Error in delete:", e);
      throw e;
    }
  }

  static async filterAndClean(threshold: number, deletableStatuses: string[]) {
    const now = Date.now();
    try {
      const orders = await (OrderModel as any).find({}).lean();
      let removedCount = 0;
      for (const o of orders) {
        const isOld = now - ((o as any).createdAt || 0) > threshold;
        const isDeletable = deletableStatuses.includes((o as any).status);
        if (isOld && isDeletable) {
          await (OrderModel as any).deleteOne({ id: (o as any).id });
          removedCount++;
        }
      }
      return removedCount;
    } catch (e: any) {
      console.error("[OrderRepository] MongoDB Error in filterAndClean:", e);
      throw e;
    }
  }
}
