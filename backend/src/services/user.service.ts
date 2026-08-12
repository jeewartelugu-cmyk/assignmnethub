import { UserRepository } from "../repositories/user.repository";
import bcrypt from 'bcryptjs';

export class UserService {
  static async getUsers() {
    return UserRepository.getAll();
  }

  static async createUser(userData: any) {
    const data = { ...userData };
    if (data.password && !data.password.startsWith('$2')) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    return UserRepository.create(data);
  }

  static async updateUser(id: string, updateData: any) {
    const dataToUpdate = { ...updateData };
    if (dataToUpdate.password && !dataToUpdate.password.startsWith('$2')) {
      dataToUpdate.password = await bcrypt.hash(dataToUpdate.password, 10);
    }
    if (dataToUpdate.newPassword && !dataToUpdate.newPassword.startsWith('$2')) {
      dataToUpdate.password = await bcrypt.hash(dataToUpdate.newPassword, 10);
      delete dataToUpdate.newPassword;
    }
    return UserRepository.update(id, dataToUpdate);
  }
}
