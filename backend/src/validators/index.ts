import { Request, Response, NextFunction } from "express";

export class Validator {
  static login(req: Request, res: Response, next: NextFunction) {
    const { id, password } = req.body || {};
    if (!id || !password) {
      return res.status(400).json({ error: "Missing ID or password" });
    }
    next();
  }

  static createCampaign(req: Request, res: Response, next: NextFunction) {
    const { name, discountPercentage, totalCoupons } = req.body || {};
    if (!name || discountPercentage === undefined || totalCoupons === undefined) {
      return res.status(400).json({ error: "Missing required campaign fields" });
    }
    next();
  }

  static claimCampaign(req: Request, res: Response, next: NextFunction) {
    const { email } = req.body || {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({ error: "A valid email is required to claim this coupon" });
    }
    next();
  }

  static createOrder(req: Request, res: Response, next: NextFunction) {
    const { id, userName, collegeId } = req.body || {};
    if (!id || !userName || !collegeId) {
      return res.status(400).json({ error: "Missing required order fields" });
    }
    next();
  }

  static createApplication(req: Request, res: Response, next: NextFunction) {
    const { id, name, email } = req.body || {};
    if (!id || !name || !email) {
      return res.status(400).json({ error: "Missing required application fields" });
    }
    next();
  }

  static createCollege(req: Request, res: Response, next: NextFunction) {
    const { id, name, shortName } = req.body || {};
    if (!id || !name || !shortName) {
      return res.status(400).json({ error: "Missing required college fields" });
    }
    next();
  }

  static createUser(req: Request, res: Response, next: NextFunction) {
    const { id, name, email, role } = req.body || {};
    if (!id || !name || !email || !role) {
      return res.status(400).json({ error: "Missing required user fields" });
    }
    next();
  }

  static createTicket(req: Request, res: Response, next: NextFunction) {
    const { id, subject, description, category } = req.body || {};
    if (!id || !subject || !description || !category) {
      return res.status(400).json({ error: "Missing required support ticket fields" });
    }
    next();
  }

  static createNotification(req: Request, res: Response, next: NextFunction) {
    const { title, message } = req.body || {};
    if (!title || !message) {
      return res.status(400).json({ error: "Missing title or message for notification" });
    }
    next();
  }

  static uploadFile(req: Request, res: Response, next: NextFunction) {
  // If sent via FormData: file is in req.file
  // If sent via JSON base64: payload is in req.body
    const file = req.file;
    const { fileName, fileContent } = req.body || {};

  // Check if either a raw file was uploaded OR base64 payload was provided
  if (!file && (!fileName || !fileContent)) {
    return res.status(400).json({ 
      error: "No file provided. Please attach a file or provide fileName and fileContent." 
    });
  }

  next();
}

  static cleanup(req: Request, res: Response, next: NextFunction) {
    const { type } = req.body || {};
    if (!type) {
      return res.status(400).json({ error: "Missing cleanup type" });
    }
    next();
  }
}