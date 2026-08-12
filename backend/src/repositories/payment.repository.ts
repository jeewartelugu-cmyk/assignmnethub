import { SalaryModel } from "../models/system.model";

export class PaymentRepository {
  static async getAllSalaries() {
    try {
      return await (SalaryModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[PaymentRepository] MongoDB Error in getAllSalaries:", e);
      throw e;
    }
  }

  static async addSalaries(salaries: any[]) {
    try {
      if (salaries && salaries.length > 0) {
        await (SalaryModel as any).insertMany(salaries);
      }
      return await (SalaryModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[PaymentRepository] MongoDB Error in addSalaries:", e);
      throw e;
    }
  }

  static async setSalaries(salaries: any[]) {
    try {
      await (SalaryModel as any).deleteMany({});
      if (salaries && salaries.length > 0) {
        await (SalaryModel as any).insertMany(salaries);
      }
      return await (SalaryModel as any).find({}).lean();
    } catch (e: any) {
      console.error("[PaymentRepository] MongoDB Error in setSalaries:", e);
      throw e;
    }
  }
}
