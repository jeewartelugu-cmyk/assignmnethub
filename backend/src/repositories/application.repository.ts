import { ApplicationModel } from "../models/application.model";

export class ApplicationRepository {
  static async getAll() {
    try {
      return await (ApplicationModel as any).find({}).sort({ createdAt: -1 }).lean();
    } catch (e: any) {
      console.error("[ApplicationRepository] MongoDB Error in getAll:", e);
      throw e;
    }
  }

  static async findById(id: string) {
    try {
      return await (ApplicationModel as any).findOne({ id }).lean();
    } catch (e: any) {
      console.error("[ApplicationRepository] MongoDB Error in findById:", e);
      throw e;
    }
  }

  static async create(application: any) {
    try {
      const doc = await (ApplicationModel as any).create(application);
      if (!doc) throw new Error("[ApplicationRepository] Failed to insert application document in MongoDB");
      return doc.toObject ? doc.toObject() : doc;
    } catch (e: any) {
      console.error("[ApplicationRepository] MongoDB Error in create:", e);
      throw e;
    }
  }

  static async update(id: string, updates: any) {
    try {
      const updated = await (ApplicationModel as any).findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after' }).lean();
      if (!updated) throw new Error(`[ApplicationRepository] Failed to update application with ID ${id}`);
      return updated;
    } catch (e: any) {
      console.error("[ApplicationRepository] MongoDB Error in update:", e);
      throw e;
    }
  }

  static async delete(id: string) {
    try {
      const result = await (ApplicationModel as any).deleteOne({ id });
      if (!result.acknowledged) throw new Error("[ApplicationRepository] Deletion was not acknowledged by MongoDB");
      return result.deletedCount > 0;
    } catch (e: any) {
      console.error("[ApplicationRepository] MongoDB Error in delete:", e);
      throw e;
    }
  }
}

