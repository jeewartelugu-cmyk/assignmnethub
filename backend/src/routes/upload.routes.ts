import { Router } from "express";
import multer from "multer";
import { UploadController } from "../controllers/upload.controller";
import { Validator } from "../validators";

const router = Router();

// Configure Multer storage (stores file in memory as a buffer)
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB file size limit
  },
});

/* 
 * IMPORTANT ORDER:
 * 1. upload.single('file') parses the incoming multipart/form-data.
 * 2. It populates `req.body` and attaches the file object to `req.file`.
 * 3. Validator.uploadFile validates the parsed fields.
 * 4. UploadController.upload handles the upload logic.
 */
router.post(
  "/", 
  upload.single("file"), // Ensures req.body & req.file are populated first!
  Validator.uploadFile, 
  UploadController.upload
);

export default router;