import { Request, Response } from "express";
import { ApplicationService } from "../services/application.service";
import { ApplicationModel } from "../models/application.model";
import { UserModel } from "../models/user.model";

export class ApplicationController {
  static async getApplications(req: Request, res: Response) {
    try {
      const apps = await ApplicationService.getApplications();
      res.json({ success: true, message: "Applications retrieved successfully", data: apps, timestamp: Date.now() });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to retrieve applications", timestamp: Date.now() });
    }
  }

  static async getApplicationById(req: Request, res: Response) {
    try {
      const app = await ApplicationService.getApplicationById(req.params.id as string);
      if (app) {
        res.json({ success: true, message: "Application found", data: app, timestamp: Date.now() });
      } else {
        res.status(404).json({ success: false, message: "Application not found", timestamp: Date.now() });
      }
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to retrieve application", timestamp: Date.now() });
    }
  }

  static async createApplication(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id || req.body.applicantUserId || req.body.userId || 'guest';
      const applicationData = {
        ...req.body,
        id: req.body.id || Math.random().toString(36).substring(2, 9),
        applicantUserId: userId,
        status: req.body.status || 'PENDING',
        submittedAt: req.body.submittedAt || req.body.timestamp || Date.now(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
      const app = await ApplicationService.createApplication(applicationData);
      res.status(201).json({ success: true, message: "Application submitted successfully", data: app, timestamp: Date.now() });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to create application", timestamp: Date.now() });
    }
  }

  static async updateApplication(req: Request, res: Response) {
    try {
      const app = await ApplicationService.updateApplication(req.params.id as string, req.body);
      if (app) {
        res.json({ success: true, message: "Application updated successfully", data: app, timestamp: Date.now() });
      } else {
        res.status(404).json({ success: false, message: "Application not found", timestamp: Date.now() });
      }
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to update application", timestamp: Date.now() });
    }
  }

  static async updateStatus(req: Request, res: Response) {
    try {
      const { status, remarks, reason, reviewedBy } = req.body;
      const app = await ApplicationService.updateStatus(req.params.id as string, {
        status,
        remarks,
        reason,
        reviewedBy: reviewedBy || (req as any).user?.id || 'admin',
        reviewedAt: Date.now(),
        updatedAt: new Date()
      });
      if (app) {
        res.json({ success: true, message: "Application status updated successfully", data: app, timestamp: Date.now() });
      } else {
        res.status(404).json({ success: false, message: "Application not found", timestamp: Date.now() });
      }
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to update application status", timestamp: Date.now() });
    }
  }

  static async deleteApplication(req: Request, res: Response) {
    try {
      const success = await ApplicationService.deleteApplication(req.params.id as string);
      if (success) {
        res.json({ success: true, message: "Application deleted successfully", timestamp: Date.now() });
      } else {
        res.status(404).json({ success: false, message: "Application not found", timestamp: Date.now() });
      }
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to delete application", timestamp: Date.now() });
    }
  }

  /** PUBLIC: check if an email already has a pending/approved application */
  static async checkEmail(req: Request, res: Response) {
    try {
      const email = String(req.query.email || '').trim().toLowerCase();
      if (!email) {
        return res.status(400).json({ success: false, message: "Email is required", timestamp: Date.now() });
      }
      const reason = await ApplicationService.checkDuplicateEmail(email);
      return res.json({
        success: true,
        exists: !!reason,
        message: reason || null,
        timestamp: Date.now()
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to check email", timestamp: Date.now() });
    }
  }

  // Suggests an existing college if the typed name matches one after normalization,
  // so the frontend dropdown can nudge the applicant toward it instead of letting
  // them create a near-duplicate college entry.
  static async checkCollege(req: Request, res: Response) {
    try {
      const name = String(req.query.name || '').trim();
      if (!name) {
        return res.status(400).json({ success: false, message: "College name is required", timestamp: Date.now() });
      }
      const match = await ApplicationService.findMatchingCollege(name);
      return res.json({
        success: true,
        matchFound: !!match,
        college: match || null,
        timestamp: Date.now()
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to check college", timestamp: Date.now() });
    }
  }

  /** DBA: Move application to a different college */
  static async moveApplication(req: Request, res: Response) {
    try {
      const { newCollegeId, newCollegeName } = req.body;
      if (!newCollegeId) {
        return res.status(400).json({ success: false, message: "newCollegeId is required", timestamp: Date.now() });
      }
      const movedBy = (req as any).user?.adminId || (req as any).user?.id || 'admin';
      const app = await ApplicationService.moveApplication(req.params.id as string, newCollegeId, newCollegeName, movedBy);
      if (app) {
        res.json({ success: true, message: "Application moved to new college successfully", data: app, timestamp: Date.now() });
      } else {
        res.status(404).json({ success: false, message: "Application not found", timestamp: Date.now() });
      }
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message || "Failed to move application", timestamp: Date.now() });
    }
  }
}

