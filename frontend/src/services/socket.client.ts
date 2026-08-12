/**
 * socket.client.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Singleton Socket.IO client.  Import `socketClient` anywhere on the frontend
 * to interact with real-time events.
 *
 * Usage:
 *   import { socketClient } from '@/services/socket.client';
 *   socketClient.on('order:updated', (payload) => console.log(payload));
 */

import { io, Socket } from "socket.io-client";

// ─── Event map (mirrors backend SocketEvent type) ────────────────────────────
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

const BACKEND_URL =
  typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:${window.location.port || 3000}`
    : "http://localhost:3000";

class SocketClient {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();
  private connected = false;

  /** Connect (or reconnect with a new token) */
  connect(token?: string): void {
    // If already connected with same token, skip
    if (this.socket?.connected && !token) return;

    // Cleanup previous connection
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.socket = io(BACKEND_URL, {
      auth: token ? { token } : {},
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity,
      timeout: 10000,
    });

    this.socket.on("connect", () => {
      this.connected = true;
      console.log("[Socket] Connected:", this.socket?.id);
    });

    this.socket.on("disconnect", (reason) => {
      this.connected = false;
      console.log("[Socket] Disconnected:", reason);
    });

    this.socket.on("connect_error", (err) => {
      console.warn("[Socket] Connection error:", err.message);
    });

    // Re-attach all stored listeners to the new socket instance
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach((cb) => {
        this.socket?.on(event, cb as any);
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  /** Subscribe to a socket event */
  on<T = any>(event: SocketEvent | string, callback: (payload: T) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // Attach to the live socket if already connected
    if (this.socket) {
      this.socket.on(event, callback as any);
    }
  }

  /** Unsubscribe from a socket event */
  off<T = any>(event: SocketEvent | string, callback: (payload: T) => void): void {
    this.listeners.get(event)?.delete(callback);
    this.socket?.off(event, callback as any);
  }

  /** Join additional rooms (e.g. after navigating to a page) */
  joinRoom(room: string): void {
    this.socket?.emit("join:room", room);
  }

  leaveRoom(room: string): void {
    this.socket?.emit("leave:room", room);
  }

  get isConnected(): boolean {
    return this.connected;
  }
}

export const socketClient = new SocketClient();
export default socketClient;
