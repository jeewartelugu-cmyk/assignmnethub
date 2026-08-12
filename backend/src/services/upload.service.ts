import path from "path";
import fs from "fs-extra";
import { UPLOAD_CONFIG } from "../config";
import { env } from "../config/env.config";

let cloudinaryClient: any = null;
let cloudinaryInitAttempted = false;

/**
 * Lazily configures the Cloudinary SDK if credentials are present. Cloudinary
 * gives us permanent, CDN-backed storage for uploads (payment QR codes, chat
 * attachments, etc.) so files survive redeploys/restarts instead of living on
 * an ephemeral local disk, which is what caused "Image not found" after the
 * QR scanner image was updated and the server later restarted.
 */
async function getCloudinary(): Promise<any | null> {
  if (cloudinaryInitAttempted) return cloudinaryClient;
  cloudinaryInitAttempted = true;

  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return null;
  }

  try {
    // @ts-ignore — resolved once `npm install` pulls in the cloudinary package
    const { v2 } = await import("cloudinary");
    v2.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    });
    cloudinaryClient = v2;
    console.log("[UploadService] Cloudinary storage is CONFIGURED and will be used for uploads.");
    return cloudinaryClient;
  } catch (e) {
    console.warn("[UploadService] CLOUDINARY_* env vars are set but the 'cloudinary' package isn't installed. Run `npm install` to enable persistent cloud storage. Falling back to local disk for now.");
    return null;
  }
}

export class UploadService {
  static async upload(fileName: string, fileContent: string) {
    const cloudinary = await getCloudinary();
    const buffer = Buffer.from(fileContent.split(",")[1] || fileContent, 'base64');

    if (cloudinary) {
      try {
        const base64 = buffer.toString('base64');
        const dataUri = `data:application/octet-stream;base64,${base64}`;
        const ext = path.extname(fileName);
        const baseName = path.basename(fileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
        const publicId = `assignservicehub/${baseName}-${Date.now()}`;

        const result = await cloudinary.uploader.upload(dataUri, {
          public_id: publicId,
          resource_type: 'auto',
          overwrite: true,
        });

        return { url: result.secure_url, name: fileName };
      } catch (e) {
        console.error("[UploadService] Cloudinary upload failed, falling back to local disk:", e);
        // fall through to local disk below
      }
    }

    // Local disk fallback (development, or Cloudinary not configured/failed)
    const uploadsDir = UPLOAD_CONFIG.DIR;
    await fs.ensureDir(uploadsDir);

    const ext = path.extname(fileName);
    const baseName = path.basename(fileName, ext);
    const safeName = `${baseName}-${Date.now()}${ext}`;
    const filePath = path.join(uploadsDir, safeName);

    await fs.writeFile(filePath, buffer);

    const publicUrl = `${UPLOAD_CONFIG.ROUTE_PATH}/${safeName}`;
    return { url: publicUrl, name: fileName };
  }
}
