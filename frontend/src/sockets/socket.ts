import { io, Socket } from "socket.io-client";
import {
  setConnected,
  setUsersInRoom,
  addUserToRoom,
  removeUserFromRoom,
  updateCursor,
  setTyping,
} from "../store/slices/realtimeSlice";
import { updateNoteFromServer } from "../store/slices/notesSlice";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

let storeRef: any = null;

// Create socket with error handling
let socketInstance: Socket | null = null;

const createSocket = (): Socket => {
  if (socketInstance) return socketInstance;

  let newSocket: Socket;
  
  try {
    newSocket = io(BACKEND, { 
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling']
    });

    newSocket.on("connect", () => {
      console.log("Socket connected");
      if (storeRef) {
        storeRef.dispatch(setConnected(true));
      }
    });

    newSocket.on("disconnect", () => {
      console.log("Socket disconnected");
      if (storeRef) {
        storeRef.dispatch(setConnected(false));
      }
    });

    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
    });

    // Real-time note updates
    newSocket.on("note:updated", (data: { noteId: string; content: string; title?: string; userId: string }) => {
      if (storeRef) {
        storeRef.dispatch(updateNoteFromServer({
          _id: data.noteId,
          content: data.content,
          ...(data.title && { title: data.title }),
        }));
      }
    });

    newSocket.on("note:saved", (data: { noteId: string; content: string; title?: string; updatedAt: string }) => {
      if (storeRef) {
        storeRef.dispatch(updateNoteFromServer({
          _id: data.noteId,
          content: data.content,
          ...(data.title && { title: data.title }),
          updatedAt: data.updatedAt,
        }));
      }
    });

    // Presence tracking
    newSocket.on("note:presence", (data: { noteId: string; users: Array<{ userId: string; userName: string; socketId: string }> }) => {
      if (storeRef) {
        storeRef.dispatch(setUsersInRoom({ noteId: data.noteId, users: data.users }));
      }
    });

    newSocket.on("note:userJoined", (data: { noteId: string; userId: string; userName: string; socketId: string }) => {
      if (storeRef) {
        storeRef.dispatch(addUserToRoom({
          noteId: data.noteId,
          user: {
            userId: data.userId || "",
            userName: data.userName || "Anonymous",
            socketId: data.socketId,
          },
        }));
      }
    });

    newSocket.on("note:userLeft", (data: { noteId: string; userId: string; socketId: string }) => {
      if (storeRef) {
        storeRef.dispatch(removeUserFromRoom({
          noteId: data.noteId,
          socketId: data.socketId || "",
        }));
      }
    });

    // Cursor tracking (logical doc position)
    newSocket.on(
      "note:cursorMove",
      (data: {
        noteId: string;
        userId: string;
        userName: string;
        socketId: string;
        cursor: { pos: number; line?: number; ch?: number };
      }) => {
        if (storeRef) {
          storeRef.dispatch(
            updateCursor({
              noteId: data.noteId,
              socketId: data.socketId,
              cursor: data.cursor,
            })
          );
        }
      }
    );

    // Typing indicators
    newSocket.on("note:typing", (data: { noteId: string; userId: string; userName: string; isTyping: boolean }) => {
      if (storeRef) {
        storeRef.dispatch(setTyping({
          noteId: data.noteId,
          userId: data.userId,
          isTyping: data.isTyping,
        }));
      }
    });
  } catch (error) {
    console.error("Failed to initialize socket:", error);
    newSocket = {
      emit: () => {},
      on: () => {},
      off: () => {},
      connected: false,
      id: null
    } as any;
  }

  socketInstance = newSocket;
  return newSocket;
};

export const initializeSocket = (store: any) => {
  storeRef = store;
  return createSocket();
};

// Export socket - will be initialized when first accessed
export const socket = createSocket();
