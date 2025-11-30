import { Server, Socket } from "socket.io";

let ioInstance: Server | null = null;

interface UserPresence {
  userId: string;
  userName: string;
  socketId: string;
  cursor?: { pos: number; line?: number; ch?: number };
}

const noteUsers: Map<string, Map<string, UserPresence>> = new Map();

export const notesSocket = (io: Server) => {
  ioInstance = io;
  io.on("connection", (socket: Socket) => {
    console.log("User connected:", socket.id);

    socket.on("note:join", (data: { noteId: string; userId: string; userName: string }) => {
      const { noteId, userId, userName } = data;
      socket.join(noteId);

      // Track user presence
      if (!noteUsers.has(noteId)) {
        noteUsers.set(noteId, new Map());
      }
      const users = noteUsers.get(noteId)!;
      users.set(socket.id, { userId, userName, socketId: socket.id });

      // Broadcast to others in the room
      socket.to(noteId).emit("note:userJoined", {
        noteId,
        userId,
        userName,
        socketId: socket.id,
      });

      // Send current users to the new joiner
      const currentUsers = Array.from(users.values());
      socket.emit("note:presence", {
        noteId,
        users: currentUsers.map((u) => ({ userId: u.userId, userName: u.userName, socketId: u.socketId })),
      });
    });

    socket.on("note:update", (data: { noteId: string; content: string; userId: string }) => {
      socket.to(data.noteId).emit("note:updated", {
        noteId: data.noteId,
        content: data.content,
        userId: data.userId,
      });
    });

    socket.on(
      "note:cursorMove",
      (data: {
        noteId: string;
        userId: string;
        userName: string;
        cursor: { pos: number; line?: number; ch?: number };
      }) => {
      // Update cursor position
      const users = noteUsers.get(data.noteId);
      if (users) {
        const user = users.get(socket.id);
        if (user) {
          user.cursor = data.cursor;
        }
      }

      // Broadcast cursor position to others (debounced on client side)
      socket.to(data.noteId).emit("note:cursorMove", {
        noteId: data.noteId,
        userId: data.userId,
        userName: data.userName,
        socketId: socket.id,
        cursor: data.cursor,
      });
      }
    );

    // Handle comment events (forwarded from controllers)
    socket.on("comment:create", (data: any) => {
      socket.to(data.noteId).emit("comment:created", data);
    });

    socket.on("comment:update", (data: any) => {
      socket.to(data.noteId).emit("comment:updated", data);
    });

    socket.on("comment:resolve", (data: any) => {
      socket.to(data.noteId).emit("comment:resolved", data);
    });

    socket.on("comment:delete", (data: any) => {
      socket.to(data.noteId).emit("comment:deleted", data);
    });

    socket.on("note:typing", (data: { noteId: string; userId: string; userName: string; isTyping: boolean }) => {
      socket.to(data.noteId).emit("note:typing", {
        noteId: data.noteId,
        userId: data.userId,
        userName: data.userName,
        isTyping: data.isTyping,
      });
    });

    // Canvas drawing events
    socket.on("canvas:draw", (data: { noteId: string; x: number; y: number; prevX: number; prevY: number; color: string; lineWidth: number; userId: string; penStyle?: "solid" | "marker" | "pencil" | "calligraphy" | "spray" }) => {
      socket.to(data.noteId).emit("canvas:draw", data);
    });

    socket.on("canvas:clear", (data: { noteId: string }) => {
      socket.to(data.noteId).emit("canvas:clear", data);
    });

    socket.on("note:leave", (data: { noteId: string }) => {
      const users = noteUsers.get(data.noteId);
      if (users) {
        const user = users.get(socket.id);
        if (user) {
          socket.to(data.noteId).emit("note:userLeft", {
            noteId: data.noteId,
            userId: user.userId,
            socketId: socket.id,
          });
        }
        users.delete(socket.id);
        if (users.size === 0) {
          noteUsers.delete(data.noteId);
        }
      }
      socket.leave(data.noteId);
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      // Clean up presence tracking
      for (const [noteId, users] of noteUsers.entries()) {
        const user = users.get(socket.id);
        if (user) {
          socket.to(noteId).emit("note:userLeft", {
            noteId,
            userId: user.userId,
            socketId: socket.id,
          });
          users.delete(socket.id);
          if (users.size === 0) {
            noteUsers.delete(noteId);
          }
        }
      }
    });
  });
};

export const getIO = () => ioInstance;
