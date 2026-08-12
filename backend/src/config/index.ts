import path from "path";
import { env } from "./env.config";

export const SERVER_CONFIG = {
  PORT: env.PORT,
  HOST: env.HOST,
  NODE_ENV: env.NODE_ENV,
};

export const DB_CONFIG = {
  PATH: path.join(process.cwd(), "database", "db.json"),
};

export const UPLOAD_CONFIG = {
  DIR: env.UPLOAD_PATH,
  ROUTE_PATH: "/uploads",
};

export const CORS_CONFIG = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-user-id", "x-user-email", "x-user-role"],
  credentials: true,
};
