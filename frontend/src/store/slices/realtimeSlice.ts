import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export interface Collaborator {
  userId: string;
  userName: string;
  socketId: string;
  cursor?: { pos: number; line?: number; ch?: number };
  isTyping?: boolean;
  color?: string;
}

interface RealtimeState {
  connected: boolean;
  usersInRoom: Record<string, Collaborator[]>; // noteId -> list of collaborators
  cursors: Record<string, Record<string, { pos: number; line?: number; ch?: number }>>; // noteId -> socketId -> cursor
  typingUsers: Record<string, Record<string, boolean>>; // noteId -> userId -> isTyping
}

const initialState: RealtimeState = {
  connected: false,
  usersInRoom: {},
  cursors: {},
  typingUsers: {},
};

const slice = createSlice({
  name: "realtime",
  initialState,
  reducers: {
    setConnected(state, action: PayloadAction<boolean>) {
      state.connected = action.payload;
    },
    setUsersInRoom(state, action: PayloadAction<{ noteId: string; users: Collaborator[] }>) {
      state.usersInRoom[action.payload.noteId] = action.payload.users;
    },
    addUserToRoom(state, action: PayloadAction<{ noteId: string; user: Collaborator }>) {
      if (!state.usersInRoom[action.payload.noteId]) {
        state.usersInRoom[action.payload.noteId] = [];
      }
      const existing = state.usersInRoom[action.payload.noteId].findIndex(
        (u) => u.socketId === action.payload.user.socketId
      );
      if (existing === -1) {
        state.usersInRoom[action.payload.noteId].push(action.payload.user);
      }
    },
    removeUserFromRoom(state, action: PayloadAction<{ noteId: string; socketId: string }>) {
      if (state.usersInRoom[action.payload.noteId]) {
        state.usersInRoom[action.payload.noteId] = state.usersInRoom[action.payload.noteId].filter(
          (u) => u.socketId !== action.payload.socketId
        );
      }
      // Clean up cursor
      if (state.cursors[action.payload.noteId]) {
        delete state.cursors[action.payload.noteId][action.payload.socketId];
      }
      // Clean up typing
      if (state.typingUsers[action.payload.noteId]) {
        delete state.typingUsers[action.payload.noteId][action.payload.socketId];
      }
    },
    updateCursor(
      state,
      action: PayloadAction<{
        noteId: string;
        socketId: string;
        cursor: { pos: number; line?: number; ch?: number };
      }>
    ) {
      if (!state.cursors[action.payload.noteId]) {
        state.cursors[action.payload.noteId] = {};
      }
      state.cursors[action.payload.noteId][action.payload.socketId] = action.payload.cursor;
    },
    setTyping(state, action: PayloadAction<{ noteId: string; userId: string; isTyping: boolean }>) {
      if (!state.typingUsers[action.payload.noteId]) {
        state.typingUsers[action.payload.noteId] = {};
      }
      state.typingUsers[action.payload.noteId][action.payload.userId] = action.payload.isTyping;
    },
    clearRoom(state, action: PayloadAction<{ noteId: string }>) {
      delete state.usersInRoom[action.payload.noteId];
      delete state.cursors[action.payload.noteId];
      delete state.typingUsers[action.payload.noteId];
    },
  },
});

export const {
  setConnected,
  setUsersInRoom,
  addUserToRoom,
  removeUserFromRoom,
  updateCursor,
  setTyping,
  clearRoom,
} = slice.actions;
export default slice.reducer;
