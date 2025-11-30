import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import notesReducer from "./slices/notesSlice";
import realtimeReducer from "./slices/realtimeSlice";
import { socketMiddleware } from "./middleware/socketMiddleware";
import { initializeSocket } from "../sockets/socket";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    notes: notesReducer,
    realtime: realtimeReducer,
  },
  middleware: (getDefault) => getDefault().concat(socketMiddleware),
});

// Initialize socket after store is created
initializeSocket(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
