import { Request, Response } from "express";
import { UserService } from "../services/user.service";

export class UserController {
  static async getUsers(req: Request, res: Response) {
    try {
      const users = await UserService.getUsers();
      res.json(users);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to retrieve users" });
    }
  }

  static async createUser(req: Request, res: Response) {
    try {
      const user = await UserService.createUser(req.body);
      res.status(201).json(user);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to create user" });
    }
  }

  static async updateUser(req: Request, res: Response) {
    try {
      const authUser = (req as any).user;
      const targetId = req.params.id as string;

      if (!authUser || (authUser.role !== 'DBA' && authUser.id !== targetId)) {
        return res.status(403).json({ error: "Forbidden. You can only update your own profile." });
      }

      const user = await UserService.updateUser(targetId, req.body);
      if (user) {
        res.json(user);
      } else {
        res.status(404).json({ error: "User not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to update user" });
    }
  }
}
