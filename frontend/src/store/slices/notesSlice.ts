import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export interface Note {
  _id: string;
  title?: string;
  content: string;
  owner?: string;
  tags?: string[];
  isArchived?: boolean;
  collaborators?: Array<{
    userId: string;
    permission: "view" | "edit" | "admin";
    addedAt: string;
  }>;
  updatedAt?: string;
}

interface NotesState {
  list: Note[];
  active: Note | null;
}

const initialState: NotesState = {
  list: [],
  active: null,
};

const notesSlice = createSlice({
  name: "notes",
  initialState,
  reducers: {
    setNotes(state, action: PayloadAction<Note[]>) {
      state.list = action.payload;
    },
    addNote(state, action: PayloadAction<Note>) {
      state.list.unshift(action.payload);
    },
    removeNote(state, action: PayloadAction<string>) {
      state.list = state.list.filter((n) => n._id !== action.payload);
      if (state.active && state.active._id === action.payload) {
        state.active = null;
      }
    },
    setActive(state, action: PayloadAction<Note | null>) {
      state.active = action.payload;
    },
    updateActiveContent(state, action: PayloadAction<{ content: string; title?: string }>) {
      if (state.active) {
        state.active.content = action.payload.content;
        if (action.payload.title !== undefined) {
          state.active.title = action.payload.title;
        }
      }
    },
    updateNoteFromServer(state, action: PayloadAction<Note>) {
      const idx = state.list.findIndex((n) => n._id === action.payload._id);
      if (idx >= 0) {
        state.list[idx] = { ...state.list[idx], ...action.payload };
      } else {
        state.list.unshift(action.payload);
      }
      if (state.active && state.active._id === action.payload._id) {
        state.active = { ...state.active, ...action.payload };
      }
    },
  },
});

export const { setNotes, addNote, removeNote, setActive, updateActiveContent, updateNoteFromServer } = notesSlice.actions;
export default notesSlice.reducer;
