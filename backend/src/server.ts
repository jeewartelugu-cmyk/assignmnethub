import http from "http";
import { connectDB } from "./database/mongodb";
import { startBackgroundMaintenance } from "./cron/maintenance";
import { initializeApp } from "./app";
import { SERVER_CONFIG } from "./config";
import { validateEnv } from "./config/env.config";
import { SocketManager } from "./socket/socket.manager";

async function startServer() {
  // Validate environment configuration
  validateEnv();

  // Connect to MongoDB Atlas
  const isMongoConnected = await connectDB();
  const dbStatus = isMongoConnected
    ? "Online (Connected to MongoDB Atlas)"
    : "Offline (Falling back to local JSON)";

  // Initialize cron intervals / background maintenance tasks
  startBackgroundMaintenance();

  // Create initialized application
  const app = await initializeApp();

  // Wrap in native HTTP server so Socket.IO can share the same port
  const httpServer = http.createServer(app as any);

  // Attach Socket.IO to the HTTP server
  SocketManager.init(httpServer);

  // Start the server
  httpServer.listen(Number(SERVER_CONFIG.PORT), SERVER_CONFIG.HOST, () => {
    console.log("\x1b[32m========================================\x1b[0m");
    console.log("\x1b[32m   SERVER STARTED SUCCESSFULLY          \x1b[0m");
    console.log("\x1b[32m========================================\x1b[0m");
    console.log(`Application Name:  \x1b[36mAssignServiceHub Backend\x1b[0m`);
    console.log(`Environment:       \x1b[36m${SERVER_CONFIG.NODE_ENV}\x1b[0m`);
    console.log(`Host:              \x1b[36m${SERVER_CONFIG.HOST}\x1b[0m`);
    console.log(`Port:              \x1b[36m${SERVER_CONFIG.PORT}\x1b[0m`);
    console.log(`Database Status:   \x1b[36m${dbStatus}\x1b[0m`);
    console.log(`WebSocket:         \x1b[36mSocket.IO Ready\x1b[0m`);
    console.log(`Server Status:     \x1b[32mOnline & Listening\x1b[0m`);
    console.log(`Local URL:         \x1b[34mhttp://localhost:${SERVER_CONFIG.PORT}\x1b[0m`);
    console.log("\x1b[32m========================================\x1b[0m\n");
  });
}

startServer();
