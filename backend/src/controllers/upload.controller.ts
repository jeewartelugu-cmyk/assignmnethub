import { Request, Response } from "express";
import { UploadService } from "../services/upload.service"; // Adjust path if needed

export class UploadController {
  static async upload(req: Request, res: Response) {
    try {
      // 1. Ensure multer actually attached the file
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // 2. Ensure the validator passed along the fileName
      const fileName = req.body.fileName;
      if (!fileName) {
        return res.status(400).json({ error: "Missing fileName in request body" });
      }

      // 3. Convert the multer memory buffer to base64 for your UploadService
      const fileBuffer = req.file.buffer.toString('base64');

      // 4. Call your service using the new base64 string
      const result = await UploadService.upload(fileName, fileBuffer);

      // 5. Send success response back to frontend
      return res.status(200).json(result);

    } catch (error) {
      console.error("UploadController Error:", error);
      return res.status(500).json({ error: "Internal server error during upload" });
    }
  }
}