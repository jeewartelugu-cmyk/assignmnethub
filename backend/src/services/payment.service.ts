import { PaymentRepository } from "../repositories/payment.repository";

export class PaymentService {
  static async getSalaries() {
    return PaymentRepository.getAllSalaries();
  }

  static async addSalaries(salaries: any[]) {
    return PaymentRepository.addSalaries(salaries);
  }

  static async setSalaries(salaries: any[]) {
    return PaymentRepository.setSalaries(salaries);
  }
}
