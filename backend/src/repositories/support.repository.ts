import { SupportTicketModel } from "../models/support.model";

export class SupportRepository {
  static async getAllTickets() {
    try {
      return await (SupportTicketModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[SupportRepository] MongoDB Error in getAllTickets:", e);
      throw e;
    }
  }

  static async createTicket(ticket: any) {
    try {
      const doc = await (SupportTicketModel as any).create(ticket);
      return doc.toObject ? doc.toObject() : doc;
    } catch (e: any) {
      console.error("[SupportRepository] MongoDB Error in createTicket:", e);
      throw e;
    }
  }

  static async updateTicket(id: string, updates: any) {
    try {
      const updated = await (SupportTicketModel as any).findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after' }).lean();
      return updated;
    } catch (e: any) {
      console.error("[SupportRepository] MongoDB Error in updateTicket:", e);
      throw e;
    }
  }
}
