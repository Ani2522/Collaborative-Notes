import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import { connectDB } from "./config/db";
import authRoutes from "./routes/auth.routes";
import notesRoutes from "./routes/noteRoutes";
import versionRoutes from "./routes/version.routes";
import shareRoutes from "./routes/share.routes";
import commentRoutes from "./routes/comment.routes";
import templateRoutes from "./routes/template.routes";
import activityRoutes from "./routes/activity.routes";
import { notesSocket } from "./sockets/notes.socket";
import { seedTemplates } from "./utils/seedTemplates";

dotenv.config();

// Validate required environment variables
if (!process.env.JWT_SECRET) {
  console.error("❌ ERROR: JWT_SECRET is not defined in environment variables!");
  console.error("Please add JWT_SECRET to your .env file:");
  console.error("JWT_SECRET=your-secret-key-change-this-in-production");
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error("❌ ERROR: MONGO_URI is not defined in environment variables!");
  console.error("Please add MONGO_URI to your .env file:");
  console.error("MONGO_URI=mongodb://localhost:27017/");
  process.exit(1);
}

console.log("✅ Environment variables validated");

connectDB();
seedTemplates();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

// Attach real-time logic
notesSocket(io);

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/notes", notesRoutes);
app.use("/api", versionRoutes);
app.use("/api", shareRoutes);
app.use("/api", commentRoutes);
app.use("/api", templateRoutes);
app.use("/api", activityRoutes);

server.listen(5000, () => console.log("Server running on port 5000"));
