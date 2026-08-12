import { CleanupService } from "../services/cleanup.service";

export function startBackgroundMaintenance() {
  // Run background maintenance task every 24 hours
  setInterval(async () => {
    try {
      await CleanupService.runAutomaticCleanup("SYSTEM_CRON");
    } catch (e) {
      console.error("Background maintenance failed:", e);
    }
  }, 24 * 60 * 60 * 1000); // 24 hours
}


