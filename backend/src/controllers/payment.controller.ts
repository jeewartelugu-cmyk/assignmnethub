import { Request, Response } from "express";
import { PaymentService } from "../services/payment.service";

export class PaymentController {
  static async getSalaries(req: Request, res: Response) {
    try {
      const salaries = await PaymentService.getSalaries();
      res.json(salaries);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve salaries" });
    }
  }

  static async addSalaries(req: Request, res: Response) {
    try {
      const salaries = await PaymentService.addSalaries(req.body);
      res.status(201).json(salaries);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to add salaries" });
    }
  }
}
