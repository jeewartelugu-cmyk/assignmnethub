import express from "express";
import path from "path";
import cors from "cors";
import cookieParser from "cookie-parser";
import apiRoutes from "./routes";
import { errorMiddleware } from "./middlewares/error.middleware";
import { CORS_CONFIG, UPLOAD_CONFIG } from "./config";

export async function initializeApp() {
  const app = express();

  app.use(cors(CORS_CONFIG));

  // 1. Parse JSON payloads (Base64 file uploads)
  app.use(express.json({ limit: '50mb' }));

  // 2. ADDED: Parse URL-encoded form submissions (CRITICAL for non-JSON form submits)
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  app.use(cookieParser());

  // Register modular API routes
  app.use("/api/v1", apiRoutes);
  app.use("/api", apiRoutes); // Alias for compatibility

  // Catch-all 404 for unmatched API routes so they don't fall back to SPA index.html
  app.use("/api/v1", (req, res) => {
    res.status(404).json({ error: `API route ${req.method} ${req.originalUrl} not found` });
  });
  app.use("/api", (req, res) => {
    res.status(404).json({ error: `API route ${req.method} ${req.originalUrl} not found` });
  });

  // Serve public/uploads statically
  app.use(UPLOAD_CONFIG.ROUTE_PATH, express.static(UPLOAD_CONFIG.DIR));

  // Global error handler
  app.use(errorMiddleware);

  // Integrate Vite or production static assets
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}

export default initializeApp;