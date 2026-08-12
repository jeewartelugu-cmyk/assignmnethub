import { CollegeRepository } from "../repositories/college.repository";
import { CollegeModel, normalizeName } from "../models/college.model";
import { ApplicationModel } from "../models/application.model";
import { UserModel } from "../models/user.model";
import { OrderModel } from "../models/order.model";
import { SocketManager } from "../socket/socket.manager";

class ApiError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "ApiError";
    Error.captureStackTrace?.(this, ApiError);
  }
}

export class CollegeService {
  static async getColleges() {
    return CollegeRepository.getAll();
  }

  static async searchColleges(query: string) {
    if (!query || query.trim().length === 0) {
      return CollegeRepository.getAll();
    }
    return CollegeRepository.search(query);
  }

  static async createCollege(collegeData: any) {
    if (!collegeData?.name || !collegeData.name.trim()) {
      throw new ApiError(400, "College name is required.");
    }

    const normalized = normalizeName(collegeData.name || '');

    // Duplicate Check: Check by normalized name via Repository or shortName via regex
    const existingByNormalized = await CollegeRepository.findByNormalizedName(collegeData.name);
    
    let existingByShortName = null;
    if (collegeData.shortName) {
      existingByShortName = await (CollegeModel as any).findOne({
        shortName: new RegExp(`^${collegeData.shortName.trim()}$`, 'i'),
        isDeleted: { $ne: true }
      }).lean();
    }

    if (existingByNormalized || existingByShortName) {
      throw new ApiError(409, "College already exists.");
    }

    return CollegeRepository.create({
      ...collegeData,
      normalizedName: normalized
    });
  }

  static async updateCollege(id: string, updateData: any) {
    const updated = await CollegeRepository.update(id, updateData);
    // Real-time: broadcast college update to global (dropdowns everywhere)
    try { 
      SocketManager.emitGlobal('college:updated', { college: updated }); 
    } catch (e) {
      console.error("[CollegeService] Socket emit error:", e);
    }
    return updated;
  }

  /**
   * COLLEGE DELETE PROTECTION
   * A college cannot be permanently deleted if it has associated Writers, Students, Orders, or Applications.
   * Instead, it will be Frozen/Archived.
   */
  static async deleteOrFreezeCollege(id: string, performedBy: string) {
    const college = await (CollegeModel as any).findOne({ id }).lean();
    if (!college) throw new ApiError(404, "College not found");

    // Check for active references
    const [writersCount, studentsCount, ordersCount, applicationsCount] = await Promise.all([
      (UserModel as any).countDocuments({ collegeId: id, role: 'WRITER', isDeleted: { $ne: true } }),
      (UserModel as any).countDocuments({ collegeId: id, role: 'CUSTOMER', isDeleted: { $ne: true } }),
      (OrderModel as any).countDocuments({ collegeId: id, isDeleted: { $ne: true } }),
      (ApplicationModel as any).countDocuments({ collegeId: id, isDeleted: { $ne: true } }),
    ]);

    const hasReferences = writersCount > 0 || studentsCount > 0 || ordersCount > 0 || applicationsCount > 0;

    if (hasReferences) {
      // FREEZE instead of delete
      await (CollegeModel as any).findOneAndUpdate(
        { id },
        {
          $set: {
            isFrozen: true,
            frozenAt: Date.now(),
            frozenReason: `Frozen instead of deleted. References: ${writersCount} writers, ${studentsCount} students, ${ordersCount} orders, ${applicationsCount} applications.`,
            status: 'FROZEN',
            updatedBy: performedBy,
          }
        },
        { returnDocument: 'after' }
      ).lean();

      return {
        frozen: true,
        message: `College cannot be permanently deleted — it has active references. It has been FROZEN instead.`,
        references: { writersCount, studentsCount, ordersCount, applicationsCount }
      };
    }

    // Safe to soft-delete
    await (CollegeModel as any).findOneAndUpdate(
      { id },
      {
        $set: {
          isDeleted: true,
          deletedAt: Date.now(),
          deletedBy: performedBy,
          status: 'DELETED',
          updatedBy: performedBy,
        }
      }
    ).lean();

    return { frozen: false, message: "College deleted successfully." };
  }
}