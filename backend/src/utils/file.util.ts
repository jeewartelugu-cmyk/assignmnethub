import path from "path";
import fs from "fs-extra";
import { UPLOAD_CONFIG } from "../config";

export const deleteFileByUrl = async (url: string) => {
  try {
    if (!url) return false;
    // Standardize URL check
    const uploadRoute = UPLOAD_CONFIG.ROUTE_PATH || "/uploads";
    if (!url.startsWith(uploadRoute)) return false;
    
    const safeName = url.substring(uploadRoute.length + 1);
    if (!safeName) return false;
    
    const filePath = path.join(UPLOAD_CONFIG.DIR, safeName);
    if (await fs.pathExists(filePath)) {
      await fs.remove(filePath);
      console.log(`[FileUtil] Successfully deleted file: ${filePath}`);
      return true;
    }
  } catch (e: any) {
    console.error(`[FileUtil] Error deleting file ${url}:`, e);
  }
  return false;
};
