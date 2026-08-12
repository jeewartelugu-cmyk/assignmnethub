/**
 * SocketManager — Singleton that owns the Socket.IO server instance.
 *
 * Rooms strategy:
 *   global              → every connected socket
 *   college:{collegeId} → DBA + Writers + Customers of that college
 *   user:{userId}       → personal room for targeted push
 *   role:dba            → all DBA users
 *   role:writer         → all Writer users
 *   role:customer       → all Customer users
 */

import { Server as IOServer, Socket } from "socket.io";
import http from "http";
import jwt from "jsonwebtoken";

// ─── Event map (shared types for frontend / backend) ─────────────────────────
export type SocketEvent =
  | "order:created"
  | "order:updated"
  | "order:deleted"
  | "order:payment_verified"
  | "application:submitted"
  | "application:approved"
  | "application:rejected"
  | "application:moved"
  | "notification:new"
  | "ticket:created"
  | "ticket:reply"
  | "ticket:closed"
  | "salary:pending"
  | "salary:paid"
  | "settings:updated"
  | "college:created"
  | "college:updated"
  | "campaign:updated"
  | "chat:message"
  | "stats:update"
  | "user:deleted";

let io: IOServer | null = null;

export const SocketManager = {
  /** Call once from server.ts after HTTP server is created */
  init(server: http.Server): IOServer {
    io = new IOServer(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true,
      },
      transports: ["websocket", "polling"],
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    // ── JWT Auth Middleware ──────────────────────────────────────────────────
    io.use((socket: Socket, next) => {
      try {
        const token =
          socket.handshake.auth?.token ||
          socket.handshake.headers?.authorization?.replace("Bearer ", "");

        if (!token) {
          // Allow unauthenticated connections for public pages (landing page)
          (socket as any).user = null;
          return next();
        }

        const secret = process.env.JWT_SECRET || "assignservicehub_secret";
        const decoded = jwt.verify(token, secret) as any;
        (socket as any).user = decoded;
        next();
      } catch (err) {
        // Token invalid — still allow connection but without user
        (socket as any).user = null;
        next();
      }
    });

    // ── Connection Handler ───────────────────────────────────────────────────
    io.on("connection", (socket: Socket) => {
      const user = (socket as any).user;

      // Every socket joins "global"
      socket.join("global");

      if (user) {
        const userId = user.userId || user.adminId || user.id || user._id;
        const role = (user.role || "").toUpperCase();
        const collegeId = user.collegeId;

        // Personal room
        if (userId) socket.join(`user:${userId}`);

        // Role room
        if (role) socket.join(`role:${role.toLowerCase()}`);

        // College room
        if (collegeId) socket.join(`college:${collegeId}`);

        console.log(
          `[Socket] Connected: ${userId} (${role}) → rooms: user:${userId}, role:${role.toLowerCase()}, college:${collegeId}`
        );
      } else {
        console.log(`[Socket] Connected: anonymous ${socket.id}`);
      }

      // Allow client to join specific rooms (e.g. for a college after login)
      socket.on("join:room", (room: string) => {
        socket.join(room);
      });

      socket.on("leave:room", (room: string) => {
        socket.leave(room);
      });

      socket.on("disconnect", (reason) => {
        const userId = user?.userId || user?.id;
        console.log(`[Socket] Disconnected: ${userId || socket.id} — reason: ${reason}`);
      });
    });

    console.log("[Socket] Socket.IO server initialized");
    return io;
  },

  /** Get the IO instance (throws if not initialized) */
  getIO(): IOServer {
    if (!io) throw new Error("[Socket] SocketManager not initialized. Call init() first.");
    return io;
  },

  /**
   * Emit a typed event to one or more rooms.
   * Silently skips if Socket.IO is not yet initialized (during startup).
   */
  emit(rooms: string | string[], event: SocketEvent, payload: any): void {
    if (!io) return;
    const targets = Array.isArray(rooms) ? rooms : [rooms];
    for (const room of targets) {
      io.to(room).emit(event, { ...payload, _ts: Date.now() });
    }
  },

  /**
   * Emit to specific user by userId (personal room).
   */
  emitToUser(userId: string, event: SocketEvent, payload: any): void {
    if (!io || !userId) return;
    io.to(`user:${userId}`).emit(event, { ...payload, _ts: Date.now() });
  },

  /**
   * Broadcast to everyone in a college.
   */
  emitToCollege(collegeId: string, event: SocketEvent, payload: any): void {
    if (!io || !collegeId) return;
    io.to(`college:${collegeId}`).emit(event, { ...payload, _ts: Date.now() });
  },

  /**
   * Broadcast globally (landing page updates, settings changes).
   */
  emitGlobal(event: SocketEvent, payload: any): void {
    if (!io) return;
    io.to("global").emit(event, { ...payload, _ts: Date.now() });
  },
};
