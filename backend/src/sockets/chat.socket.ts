import { SocketManager } from "../socket/socket.manager";

export function getIO() {
  try {
    return SocketManager.getIO();
  } catch (err) {
    return null;
  }
}
