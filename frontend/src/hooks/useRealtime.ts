/**
 * useRealtime.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Mount this hook ONCE at the App root. It:
 *   1. Connects Socket.IO with the current user's JWT token.
 *   2. Reconnects when the user logs in/out or token changes.
 *   3. Calls the provided per-event callbacks to update React state.
 *
 * Every dashboard (DBA / Writer / Customer) should use this hook's callbacks
 * to refresh their local state slices on real-time events without polling.
 *
 * Usage in App.tsx:
 *   const { onOrderEvent, onNotification, ... } = useRealtime({
 *     onOrderCreated:  (order) => refetchOrders(),
 *     onOrderUpdated:  (order) => updateOrderInList(order),
 *     onNotification:  (notif) => addNotification(notif),
 *     ...
 *   });
 */

import { useEffect } from "react";
import { socketClient } from "../services/socket.client";
import { useSocketEvent } from "./useSocket";

export interface RealtimeHandlers {
  // Orders
  onOrderCreated?: (order: any) => void;
  onOrderUpdated?: (order: any) => void;
  onOrderDeleted?: (data: { id: string }) => void;
  onPaymentVerified?: (order: any) => void;
  // Applications
  onApplicationSubmitted?: (application: any) => void;
  onApplicationApproved?: (application: any) => void;
  onApplicationRejected?: (application: any) => void;
  onApplicationMoved?: (application: any) => void;
  // Notifications
  onNotification?: (notification: any) => void;
  // Support Tickets
  onTicketCreated?: (ticket: any) => void;
  onTicketReply?: (data: any) => void;
  onTicketClosed?: (ticket: any) => void;
  // Salary
  onSalaryPending?: (data: any) => void;
  onSalaryPaid?: (data: any) => void;
  // Settings / Pricing
  onSettingsUpdated?: (data: { section: string; data: any }) => void;
  // Colleges
  onCollegeCreated?: (college: any) => void;
  onCollegeUpdated?: (college: any) => void;
  // Campaigns / Coupons / Announcements
  onCampaignUpdated?: (data: { action: string; campaign?: any; id?: string }) => void;
  // Chat
  onChatMessage?: (message: any) => void;
  // Stats
  onStatsUpdate?: (stats: any) => void;
}

export function useRealtime(handlers: RealtimeHandlers = {}) {
  // ── Connect socket on mount, reconnect when token changes ──────────────────
  useEffect(() => {
    const token = localStorage.getItem("token") || undefined;
    socketClient.connect(token);

    // Listen for storage changes (login / logout)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "token") {
        const newToken = e.newValue || undefined;
        socketClient.connect(newToken);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      // Do NOT disconnect on unmount — the App root always stays mounted
    };
  }, []);

  // ── Subscribe to events ────────────────────────────────────────────────────
  useSocketEvent("order:created", (p: any) => {
    handlers.onOrderCreated?.(p.order ?? p);
  });

  useSocketEvent("order:updated", (p: any) => {
    handlers.onOrderUpdated?.(p.order ?? p);
  });

  useSocketEvent("order:deleted", (p: any) => {
    handlers.onOrderDeleted?.(p);
  });

  useSocketEvent("order:payment_verified", (p: any) => {
    handlers.onPaymentVerified?.(p.order ?? p);
  });

  useSocketEvent("application:submitted", (p: any) => {
    handlers.onApplicationSubmitted?.(p.application ?? p);
  });

  useSocketEvent("application:approved", (p: any) => {
    handlers.onApplicationApproved?.(p.application ?? p);
  });

  useSocketEvent("application:rejected", (p: any) => {
    handlers.onApplicationRejected?.(p.application ?? p);
  });

  useSocketEvent("application:moved", (p: any) => {
    handlers.onApplicationMoved?.(p.application ?? p);
  });

  useSocketEvent("notification:new", (p: any) => {
    handlers.onNotification?.(p);
  });

  useSocketEvent("ticket:created", (p: any) => {
    handlers.onTicketCreated?.(p.ticket ?? p);
  });

  useSocketEvent("ticket:reply", (p: any) => {
    handlers.onTicketReply?.(p);
  });

  useSocketEvent("ticket:closed", (p: any) => {
    handlers.onTicketClosed?.(p.ticket ?? p);
  });

  useSocketEvent("salary:pending", (p: any) => {
    handlers.onSalaryPending?.(p);
  });

  useSocketEvent("salary:paid", (p: any) => {
    handlers.onSalaryPaid?.(p);
  });

  useSocketEvent("settings:updated", (p: any) => {
    handlers.onSettingsUpdated?.(p);
  });

  useSocketEvent("college:created", (p: any) => {
    handlers.onCollegeCreated?.(p.college ?? p);
  });

  useSocketEvent("college:updated", (p: any) => {
    handlers.onCollegeUpdated?.(p.college ?? p);
  });

  useSocketEvent("campaign:updated", (p: any) => {
    handlers.onCampaignUpdated?.(p);
  });

  useSocketEvent("chat:message", (p: any) => {
    handlers.onChatMessage?.(p);
  });

  useSocketEvent("stats:update", (p: any) => {
    handlers.onStatsUpdate?.(p);
  });
}
