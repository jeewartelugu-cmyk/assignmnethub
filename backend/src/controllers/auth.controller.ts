import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";
import { verifyRefreshToken, generateAccessToken, generateRefreshToken, REFRESH_TOKEN_MAX_AGE_MS } from "../utils/jwt.utils";
import bcrypt from 'bcryptjs';
import { UserRepository } from "../repositories/user.repository";

export class AuthController {
  static async login(req: Request, res: Response) {
    try {
      const { id, password, rememberMe } = req.body;
      const result = await AuthService.login(id, password, !!rememberMe);
      if (result) {
        try {
          const { AuditLogModel } = await import("../models/system.model");
          const { IdGenerator } = await import("../utils/id.util");
          await (AuditLogModel as any).create([{
            id: IdGenerator.generate(),
            action: 'LOGIN',
            adminId: result.user.userId || result.user.adminId || result.user.id,
            adminName: result.user.name,
            timestamp: Date.now(),
            details: `User ${result.user.name} logged in successfully.`
          }]);
        } catch (err) {
          console.error("Failed to write login audit log:", err);
        }

        const maxAge = rememberMe ? REFRESH_TOKEN_MAX_AGE_MS.REMEMBER_ME : REFRESH_TOKEN_MAX_AGE_MS.DEFAULT;
        res.cookie('refreshToken', result.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge
        });
        res.json({ accessToken: result.accessToken, user: result.user, rememberMe: !!rememberMe, expiresIn: maxAge });
      } else {
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Login failed" });
    }
  }

  static async register(req: Request, res: Response) {
    try {
      const { name, email, password, role, mobile, phone, collegeId, collegeName, college, dob } = req.body;
      const user = await AuthService.register({
        name,
        email,
        password,
        role,
        mobile: mobile || phone,
        phone: phone || mobile,
        collegeId: collegeId || college,
        collegeName: collegeName || college,
        dob
      });
      res.json({ message: "Registration successful. Please verify your OTP.", email: user.email, mobile: user.mobile, userId: user.userId || user.adminId });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  static async verifyOTP(req: Request, res: Response) {
      try {
          const { identifier, otp } = req.body;
          await AuthService.verifyOTP(identifier, otp);
          res.json({ message: "Account verified successfully." });
      } catch (e: any) {
          const status = e.message.includes('not found') ? 404 : 400;
          res.status(status).json({ error: e.message });
      }
  }

  static async resendOTP(req: Request, res: Response) {
      try {
          const { identifier } = req.body;
          await AuthService.resendOTP(identifier);
          res.json({ message: "OTP resent successfully." });
      } catch (e: any) {
          res.status(500).json({ error: e.message });
      }
  }

  static async logout(req: Request, res: Response) {
      const authUser = (req as any).user;
      if (authUser) {
        try {
          const { AuditLogModel } = await import("../models/system.model");
          const { IdGenerator } = await import("../utils/id.util");
          await (AuditLogModel as any).create([{
            id: IdGenerator.generate(),
            action: 'LOGOUT',
            adminId: authUser.userId || authUser.adminId || authUser.id,
            adminName: authUser.name,
            timestamp: Date.now(),
            details: `User ${authUser.name} logged out.`
          }]);
        } catch (err) {
          console.error("Failed to write logout audit log:", err);
        }
      }
      res.clearCookie('refreshToken');
      res.json({ message: "Logged out" });
  }

  static async refresh(req: Request, res: Response) {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) return res.sendStatus(401);
      try {
          const payload = verifyRefreshToken(refreshToken) as any;
          const user = await UserRepository.findById(payload.id);
          if (!user) return res.sendStatus(403);
          const rememberMe = !!payload.rememberMe;
          const accessToken = generateAccessToken(user);
          // Rotate the refresh token so a "remember me" session keeps renewing itself
          const newRefreshToken = generateRefreshToken(user, rememberMe);
          const maxAge = rememberMe ? REFRESH_TOKEN_MAX_AGE_MS.REMEMBER_ME : REFRESH_TOKEN_MAX_AGE_MS.DEFAULT;
          res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge
          });
          res.json({ accessToken });
      } catch (err) {
          res.sendStatus(403);
      }
  }

  static async changePassword(req: Request, res: Response) {
      try {
          const userId = (req as any).user?.id || (req as any).user?.email || req.body.userId || req.body.id || req.body.email;
          const { currentPassword, newPassword } = req.body;
          if (!userId) {
              return res.status(401).json({ error: "Unauthorized" });
          }
          await AuthService.changePassword(userId, currentPassword, newPassword);
          res.json({ message: "Password updated successfully" });
      } catch (e: any) {
          res.status(400).json({ error: e.message || "Failed to change password" });
      }
  }

  static async forgotPassword(req: Request, res: Response) {
      try {
          const { email } = req.body;
          await AuthService.forgotPassword(email);
          res.json({ message: "Password reset OTP sent to your email." });
      } catch (e: any) {
          res.status(500).json({ error: e.message });
      }
  }

  static async resetPassword(req: Request, res: Response) {
      try {
          const { email, otp, newPassword } = req.body;
          await AuthService.resetPassword(email, otp, newPassword);
          res.json({ message: "Password reset successful. Please login with your new password." });
      } catch (e: any) {
          res.status(500).json({ error: e.message });
      }
  }

  static async me(req: Request, res: Response) {
      try {
          const tokenUser = (req as any).user;
          if (!tokenUser || !tokenUser.id) {
              res.status(401).json({ error: "Not authenticated" });
              return;
          }
          const user = await UserRepository.findById(tokenUser.id);
          if (!user) {
              res.status(404).json({ error: "User not found" });
              return;
          }
          const { password, ...safeUser } = user;
          res.json({ user: safeUser });
      } catch (e: any) {
          res.status(500).json({ error: e.message || "Failed to fetch session" });
      }
  }
}
