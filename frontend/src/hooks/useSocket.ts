/**
 * useSocket.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Low-level hook: subscribe to a typed socket event and clean up on unmount.
 *
 * Usage:
 *   useSocketEvent('order:updated', (payload) => {
 *     setOrders(prev => prev.map(o => o.id === payload.order.id ? payload.order : o));
 *   });
 */

import { useEffect, useRef } from "react";
import { socketClient, SocketEvent } from "../services/socket.client";

export function useSocketEvent<T = any>(
  event: SocketEvent | string,
  handler: (payload: T) => void,
  deps: any[] = []
): void {
  const handlerRef = useRef(handler);

  // Keep handler ref up to date without re-subscribing
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const stableHandler = (payload: T) => handlerRef.current(payload);
    socketClient.on(event, stableHandler);
    return () => {
      socketClient.off(event, stableHandler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, ...deps]);
}
