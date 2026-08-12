import { CollegeModel, normalizeName } from "../models/college.model";

export class CollegeRepository {
  static async getAll() {
    try {
      return await (CollegeModel as any).find({ isDeleted: { $ne: true } }).lean();
    } catch (e: any) {
      console.error("[CollegeRepository] MongoDB Error in getAll:", e);
      throw e;
    }
  }

  static async findByNormalizedName(rawName: string) {
    try {
      const normalized = normalizeName(rawName);
      return await (CollegeModel as any)
        .findOne({
          normalizedName: normalized,
          isDeleted: { $ne: true }
        })
        .lean();
    } catch (e: any) {
      console.error("[CollegeRepository] MongoDB Error in findByNormalizedName:", e);
      throw e;
    }
  }

  static async search(query: string) {
    try {
      const regex = new RegExp(query.trim(), 'i');
      return await (CollegeModel as any)
        .find({
          isDeleted: { $ne: true },
          isApproved: true,
          $or: [{ name: regex }, { shortName: regex }]
        })
        .limit(20)
        .lean();
    } catch (e: any) {
      console.error("[CollegeRepository] MongoDB Error in search:", e);
      throw e;
    }
  }

  static async findById(id: string) {
    try {
      return await (CollegeModel as any).findOne({ id, isDeleted: { $ne: true } }).lean();
    } catch (e: any) {
      console.error("[CollegeRepository] MongoDB Error in findById:", e);
      throw e;
    }
  }

  static async create(college: any) {
    try {
      const doc = await (CollegeModel as any).create(college);
      if (!doc) throw new Error("[CollegeRepository] Failed to insert college document in MongoDB");
      return doc.toObject ? doc.toObject() : doc;
    } catch (e: any) {
      console.error("[CollegeRepository] MongoDB Error in create:", e);
      throw e;
    }
  }

  static async update(id: string, updates: any) {
    try {
      const updated = await (CollegeModel as any).findOneAndUpdate(
        { id, isDeleted: { $ne: true } },
        { $set: updates },
        { returnDocument: 'after' }
      ).lean();
      if (!updated) throw new Error(`[CollegeRepository] Failed to update college with ID ${id}`);
      return updated;
    } catch (e: any) {
      console.error("[CollegeRepository] MongoDB Error in update:", e);
      throw e;
    }
  }
}