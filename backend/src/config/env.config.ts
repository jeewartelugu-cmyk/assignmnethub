import dotenv from "dotenv";
import path from "path";

// Load environment variables from .env file
dotenv.config();

export interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  HOST: string;
  MONGODB_URI?: string;
  JWT_SECRET?: string;
  JWT_REFRESH_SECRET?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  SMTP_HOST?: string;
  SMTP_PORT?: number;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  SMTP_FROM?: string;
  UPLOAD_PATH: string;
  LOG_LEVEL: string;
}

// Map, parse, and supply fallback values for local development
export const env: EnvConfig = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
  NODE_ENV: process.env.NODE_ENV || "development",
  HOST: process.env.HOST || "0.0.0.0",
  MONGODB_URI: process.env.MONGODB_URI || process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD,
  SMTP_FROM: process.env.SMTP_FROM,
  UPLOAD_PATH: process.env.UPLOAD_PATH || path.join(process.cwd(), "public", "uploads"),
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
};

/**
 * Validates the loaded environment variables.
 * Under production environment, we ensure critical variables are populated.
 */
export function validateEnv() {
  const missingRequired: string[] = [];
  const isProd = env.NODE_ENV === "production";

  // Define required keys
  const requiredKeys: (keyof EnvConfig)[] = isProd
    ? ["JWT_SECRET", "JWT_REFRESH_SECRET", "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"] // Stricter in production mode
    : ["JWT_SECRET"]; // JWT_SECRET is usually needed for some flows, but we can be lenient

  for (const key of requiredKeys) {
    if (!env[key]) {
      missingRequired.push(key);
    }
  }

  // Check SMTP configuration separately for non-blocking warnings
  const smtpKeys: (keyof EnvConfig)[] = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"];
  const missingSmtp = smtpKeys.filter(key => !env[key]);

  if (missingRequired.length > 0) {
    console.warn(`\x1b[33m[Config Warning] Missing recommended environment variables: ${missingRequired.join(", ")}\x1b[0m`);
    if (isProd) {
      throw new Error(`Missing required environment variables: ${missingRequired.join(", ")}`);
    }
  }

  if (missingSmtp.length > 0 && !isProd) {
    console.log(`\x1b[34m[Info] SMTP Mailer is not fully configured (${missingSmtp.join(", ")} missing). Real emails will not be sent.\x1b[0m`);
  }

  // Friendly log of active integration statuses on start
  console.log("\n========================================");
  console.log("   ENVIRONMENT CONFIGURATION VALIDATED   ");
  console.log("========================================");
  console.log(`Port:               ${env.PORT}`);
  console.log(`Node Environment:   ${env.NODE_ENV}`);
  console.log(`Host:               ${env.HOST}`);
  console.log(`MongoDB URI:        ${env.MONGODB_URI ? "CONFIGURED" : "NOT CONFIGURED (Using local file db.json)"}`);
  console.log(`JWT Authentication: ${env.JWT_SECRET && env.JWT_REFRESH_SECRET ? "CONFIGURED (Ready)" : "NOT FULLY CONFIGURED (Using local session fallback)"}`);
  console.log(`Cloudinary Storage: ${env.CLOUDINARY_CLOUD_NAME ? "CONFIGURED (Ready)" : "NOT CONFIGURED (Using local filesystem)"}`);
  console.log(`SMTP Mailer:        ${env.SMTP_HOST ? "CONFIGURED (Ready)" : "NOT CONFIGURED"}`);
  console.log(`Log Level:          ${env.LOG_LEVEL}`);
  console.log("========================================\n");
}
