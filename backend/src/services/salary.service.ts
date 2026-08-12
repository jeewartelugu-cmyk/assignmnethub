import { SystemRepository } from "../repositories/system.repository";
import { OrderRepository } from "../repositories/order.repository";
import { UserRepository } from "../repositories/user.repository";
import { SalaryModel } from "../models/system.model";
import { WriterPaymentModel, WriterPaymentDetailsModel } from "../models/writer_payment.model";
import { IdGenerator } from "../utils/id.util";
import { WriterPaymentStatus, SalaryLog, WriterPayment, WriterPaymentDetails } from "../../../shared/types";
import { SocketManager } from "../socket/socket.manager";

export class SalaryService {
  static async onOrderCompleted(orderId: string) {
    const order = await OrderRepository.findById(orderId);
    if (!order || !order.writerId) return;

    const amount = typeof order.writerEarnings === 'number' ? order.writerEarnings : (order.amount * 70) / 100;
    const writer = await UserRepository.findById(order.writerId);
    
    const date = new Date();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();

    const salaryLog: SalaryLog = {
      id: IdGenerator.generate(),
      userId: order.writerId,
      userName: writer?.name || "Unknown Writer",
      collegeId: order.writerCollegeId || writer?.collegeId || order.collegeId,
      amount: amount,
      orderId: order.id,
      paidStatus: 'PENDING',
      timestamp: Date.now()
    };

    try {
      const created = await (SalaryModel as any).create(salaryLog);
      if (!created) throw new Error("Failed to create SalaryLog in MongoDB");
    } catch (e) {
      console.error("[SalaryService] MongoDB Error in onOrderCompleted:", e);
      throw e;
    }

    // Update Writer Monthly Payment Record
    await this.updateMonthlyPayment(order.writerId, month, year, amount);

    // Real-time: notify writer that salary is pending
    try {
      SocketManager.emitToUser(order.writerId, 'salary:pending', { orderId, amount, month, year });
      SocketManager.emit('role:dba', 'salary:pending', { writerId: order.writerId, orderId, amount, month, year });
    } catch (e) {}
  }

  static async updateMonthlyPayment(writerId: string, month: string, year: number, amount: number) {
    const writer = await UserRepository.findById(writerId);
    if (!writer) return;

    try {
      const query = { writerId, month, year };
      let payment = await (WriterPaymentModel as any).findOne(query);
      if (!payment) {
        payment = new WriterPaymentModel({
          id: IdGenerator.generate(),
          paymentId: `PAY-${IdGenerator.generate().slice(0, 8).toUpperCase()}`,
          writerId,
          writerUserId: writerId,
          writerName: writer.name,
          collegeId: writer.collegeId || "",
          collegeName: writer.collegeName || "",
          month,
          year,
          completedOrders: 1,
          totalSalary: amount,
          paidAmount: 0,
          pendingAmount: amount,
          paymentStatus: WriterPaymentStatus.PENDING,
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
      } else {
        payment.completedOrders += 1;
        payment.totalSalary += amount;
        payment.pendingAmount += amount;
        payment.updatedAt = Date.now();
      }
      const saved = await payment.save();
      if (!saved) throw new Error("Failed to persist WriterPayment record in MongoDB");
    } catch (e) {
      console.error("[SalaryService] MongoDB Error in updateMonthlyPayment:", e);
      throw e;
    }
  }

  static async getWriterPaymentDetails(writerId: string): Promise<WriterPaymentDetails | null> {
    const writer = await UserRepository.findById(writerId);
    if (!writer) return null;

    try {
      return await (WriterPaymentDetailsModel as any).findOne({ writerId: writer.id }).lean() as WriterPaymentDetails | null;
    } catch (e) {
      console.error("[SalaryService] MongoDB Error in getWriterPaymentDetails:", e);
      throw e;
    }
  }

  static async updateWriterPaymentDetails(writerId: string, details: Partial<WriterPaymentDetails>) {
    const writer = await UserRepository.findById(writerId);
    const { _id, __v, ...cleanDetails } = details as any;

    try {
      console.log("[SalaryService] Updating writer payment details, writerId:", writerId, "details:", details);
      
      const existing = await (WriterPaymentDetailsModel as any).findOne({ writerId });
      console.log("[SalaryService] Existing details:", existing);

      const updateData: any = { 
        ...cleanDetails, 
        writerId,
        writerUserId: writerId,
        writerName: writer ? writer.name : (cleanDetails.writerName || (existing ? existing.writerName : '')),
        collegeId: writer ? writer.collegeId : (cleanDetails.collegeId || (existing ? existing.collegeId : '')),
        collegeName: writer ? writer.collegeName : (cleanDetails.collegeName || (existing ? existing.collegeName : '')),
        updatedAt: Date.now() 
      };
      
      console.log("[SalaryService] updateData prepared:", updateData);

      if (!existing && !cleanDetails.id) updateData.id = IdGenerator.generate();
      if (!updateData.id && existing) updateData.id = existing.id;
      if (!updateData.id) updateData.id = IdGenerator.generate();
      
      console.log("[SalaryService] Final updateData with ID:", updateData);

      const updated = await (WriterPaymentDetailsModel as any).findOneAndUpdate(
        { writerId },
        { $set: updateData },
        { upsert: true, returnDocument: 'after', runValidators: true }
      ).lean() as WriterPaymentDetails;
      
      console.log("[SalaryService] Successfully updated/upserted:", updated);
      return updated;
    } catch (e: any) {
      console.error("[SalaryService] MongoDB Error in updateWriterPaymentDetails:", e);
      // Try to extract more validation error details if available
      if (e.name === 'ValidationError') {
         console.error("[SalaryService] Validation errors:", e.errors);
      }
      throw e;
    }
  }

  static async getWriterSalaryLogs(writerId: string) {
    const writer = await UserRepository.findById(writerId);
    if (!writer) return [];
    try {
      return await (SalaryModel as any).find({ userId: writer.id }).sort({ timestamp: -1 }).lean();
    } catch (e) {
      console.error("[SalaryService] MongoDB Error in getWriterSalaryLogs:", e);
      throw e;
    }
  }

  static async getWriterSalaries(writerId: string) {
    const writer = await UserRepository.findById(writerId);
    if (!writer) return [];
    try {
      return await (WriterPaymentModel as any).find({ writerId: writer.id }).sort({ year: -1, month: -1 }).lean();
    } catch (e: any) {
      console.error("[SalaryService] MongoDB Error in getWriterSalaries:", e);
      throw e;
    }
  }

  static async getAllSalaries() {
    try {
      return await (WriterPaymentModel as any).find({}).sort({ updatedAt: -1 }).lean();
    } catch (e: any) {
      console.error("[SalaryService] MongoDB Error in getAllSalaries:", e);
      throw e;
    }
  }

  static async getAllPaymentDetails() {
    try {
      return await (WriterPaymentDetailsModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[SalaryService] MongoDB Error in getAllPaymentDetails:", e);
      throw e;
    }
  }

  static async deleteWriterPaymentDetails(writerId: string) {
    try {
      console.log("[SalaryService] Deleting writer payment details for writerId:", writerId);
      return await (WriterPaymentDetailsModel as any).deleteOne({ writerId });
    } catch (e: any) {
      console.error("[SalaryService] MongoDB Error in deleteWriterPaymentDetails:", e);
      throw e;
    }
  }

  static async processPayment(paymentId: string, paymentData: { transactionId: string, remarks?: string, paidBy: string }) {
    const mongoose = await import("mongoose");
    const session = await mongoose.default.startSession();
    session.startTransaction();

    try {
      const { OrderModel } = await import("../models/order.model");
      const { NotificationModel } = await import("../models/notification.model");
      const { AuditLogModel } = await import("../models/system.model");

      const payment = await (WriterPaymentModel as any).findOne({ paymentId }).session(session);
      if (!payment) {
        await session.abortTransaction();
        session.endSession();
        return null;
      }

      const originalPending = payment.pendingAmount;

      payment.transactionId = paymentData.transactionId;
      payment.remarks = paymentData.remarks;
      payment.paidBy = paymentData.paidBy;
      payment.paymentStatus = WriterPaymentStatus.PAID;
      payment.paymentDate = Date.now();
      payment.paidAmount += originalPending;
      payment.pendingAmount = 0;
      payment.updatedAt = Date.now();
      
      const savedPayment = await payment.save({ session });
      if (!savedPayment) throw new Error("Failed to save WriterPayment in MongoDB");

      // Find all pending salary logs for this writer
      const pendingLogs = await (SalaryModel as any).find({ userId: payment.writerId, paidStatus: 'PENDING' }).session(session).lean();
      
      // Helper to check if a timestamp matches the month and year of the payment
      const matchesMonthAndYear = (timestamp: number, monthStr: string, yearNum: number) => {
        const d = new Date(timestamp);
        const m = d.toLocaleString('default', { month: 'long' });
        const y = d.getFullYear();
        return m.toLowerCase() === monthStr.toLowerCase() && y === yearNum;
      };

      const logsToUpdate = pendingLogs.filter((log: any) => 
        matchesMonthAndYear(log.timestamp, payment.month, payment.year)
      );

      const logIds = logsToUpdate.map((l: any) => l._id);
      const orderIds = logsToUpdate.map((l: any) => l.orderId).filter(Boolean);

      if (logIds.length > 0) {
        const updateLogsRes = await (SalaryModel as any).updateMany(
          { _id: { $in: logIds } },
          { $set: { paidStatus: 'PAID', paymentDetails: `Ref: ${paymentData.transactionId}` } },
          { session }
        );
        if (!updateLogsRes.acknowledged) throw new Error("Failed to update SalaryLogs in MongoDB");
      }

      if (orderIds.length > 0) {
        const updateOrdersRes = await (OrderModel as any).updateMany(
          { id: { $in: orderIds } },
          { $set: { salaryStatus: 'PAID' } },
          { session }
        );
        if (!updateOrdersRes.acknowledged) throw new Error("Failed to update Orders salary status in MongoDB");
      }

      // Generate Salary Paid Notification
      const notificationId = IdGenerator.generate();
      const newNotification = {
        id: notificationId,
        targetUserId: payment.writerId,
        isGlobal: false,
        title: "Salary Paid 💸",
        message: `Your salary payout of ₹${originalPending.toLocaleString()} for ${payment.month} ${payment.year} has been processed. Ref: ${paymentData.transactionId}.`,
        isRead: false,
        timestamp: Date.now()
      };
      await (NotificationModel as any).create([newNotification], { session });

      // Create Audit Log
      const auditId = IdGenerator.generate();
      const newAuditLog = {
        id: auditId,
        action: 'SALARY_PAID',
        adminId: paymentData.paidBy,
        adminName: paymentData.paidBy,
        timestamp: Date.now(),
        details: `Payout of ₹${originalPending} marked as paid to writer ${payment.writerId} (${payment.writerName}) by ${paymentData.paidBy}.`
      };
      await (AuditLogModel as any).create([newAuditLog], { session });

      // Commit transaction
      await session.commitTransaction();
      session.endSession();

      // Real-time: notify writer salary is paid
      try {
        SocketManager.emitToUser(payment.writerId, 'salary:paid', { payment: payment.toObject() });
        SocketManager.emit('role:dba', 'salary:paid', { payment: payment.toObject() });
      } catch (e) {}

      return payment;
    } catch (e) {
      await session.abortTransaction();
      session.endSession();
      console.error("Error processing salary payment transaction:", e);
      throw e;
    }
  }
}
