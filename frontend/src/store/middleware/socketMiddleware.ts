import type { Middleware } from "@reduxjs/toolkit";
import { socket } from "../../sockets/socket";
import { updateActiveContent } from "../slices/notesSlice";

export const socketMiddleware: Middleware = (store) => (next) => (action) => {
  // When user dispatches updateActiveContent, emit to server
  if (action.type === updateActiveContent.type) {
    const state = store.getState();
    const note = state.notes.active;
    if (note) {
      socket.emit("note:edit", { noteId: note._id, content: action.payload.content });
    }
  }
  return next(action);
};
