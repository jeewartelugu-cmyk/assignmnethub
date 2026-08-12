import mongoose from "mongoose";
import { UserModel } from "../models/user.model";
import { isConnected } from "../database/mongodb";

export class UserRepository {
  static normalizeUser(u: any) {
    if (!u) return null;
    const mongoId = u._id ? String(u._id) : (u.id || Math.random().toString(36).substring(2, 11));
    const publicId = u.userId || u.adminId || mongoId;
    return {
      ...u,
      _id: mongoId,
      id: mongoId,
      userId: publicId,
      adminId: u.adminId || publicId
    };
  }

  static async getAll() {
    try {
      const list = await (UserModel as any).find({}).lean();
      return list.map(u => UserRepository.normalizeUser(u));
    } catch (e: any) {
      console.error("[UserRepository] MongoDB Error in getAll:", e);
      throw e;
    }
  }

  static async findById(id: string) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return null;
    try {
      const orConditions: any[] = [{ id }, { userId: id }, { adminId: id }];
      if (mongoose.Types.ObjectId.isValid(id)) {
        orConditions.push({ _id: id });
      }
      const user = await (UserModel as any).findOne({
        $or: orConditions
      }).lean();
      if (user) return UserRepository.normalizeUser(user);
      return null;
    } catch (e: any) {
      console.error("[UserRepository] MongoDB Error in findById:", e);
      throw e;
    }
  }

  static async findByLogin(idOrEmailOrAdminIdOrPhone: string) {
    const cleanId = String(idOrEmailOrAdminIdOrPhone || '').trim().toLowerCase();
    if (!cleanId) return null;
    try {
      const orConditions: any[] = [
        { email: new RegExp(`^${cleanId}$`, 'i') },
        { id: idOrEmailOrAdminIdOrPhone },
        { userId: idOrEmailOrAdminIdOrPhone },
        { adminId: idOrEmailOrAdminIdOrPhone },
        { phone: idOrEmailOrAdminIdOrPhone },
        { mobile: idOrEmailOrAdminIdOrPhone }
      ];
      if (mongoose.Types.ObjectId.isValid(idOrEmailOrAdminIdOrPhone)) {
        orConditions.push({ _id: idOrEmailOrAdminIdOrPhone });
      }
      const user = await (UserModel as any).findOne({
        $or: orConditions
      }).lean();
      if (user) return UserRepository.normalizeUser(user);
      return null;
    } catch (e: any) {
      console.error("[UserRepository] MongoDB Error in findByLogin:", e);
      throw e;
    }
  }

  static async create(user: any) {
    const normalized = UserRepository.normalizeUser(user);
    try {
      const { _id, ...userData } = normalized;
      const newUser = await (UserModel as any).create(userData);
      if (!newUser) throw new Error("[UserRepository] Failed to insert user document in MongoDB");
      return UserRepository.normalizeUser(newUser.toObject ? newUser.toObject() : newUser);
    } catch (e: any) {
      console.error("[UserRepository] MongoDB Error in create:", e);
      throw e;
    }
  }

  static async delete(id: string) {
    try {
      const orConditions: any[] = [{ id }];
      if (mongoose.Types.ObjectId.isValid(id)) {
        orConditions.push({ _id: id });
      }
      const res = await (UserModel as any).deleteOne({ $or: orConditions });
      if (!res.acknowledged) throw new Error("[UserRepository] User deletion was not acknowledged by MongoDB");
      return res.deletedCount > 0;
    } catch (e: any) {
      console.error("[UserRepository] MongoDB Error in delete:", e);
      throw e;
    }
  }

  static async update(id: string, updates: any) {
    try {
      const orConditions: any[] = [{ id }];
      if (mongoose.Types.ObjectId.isValid(id)) {
        orConditions.push({ _id: id });
      }
      const updated = await (UserModel as any).findOneAndUpdate(
        { $or: orConditions }, 
        { $set: updates }, 
        { returnDocument: 'after' }
      ).lean();
      if (!updated) throw new Error(`[UserRepository] Failed to update user or user not found with ID ${id}`);
      return UserRepository.normalizeUser(updated);
    } catch (e: any) {
      console.error("[UserRepository] MongoDB Error in update:", e);
      throw e;
    }
  }
}
