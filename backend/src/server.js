import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDatabase } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

import queueRoutes from "./routes/queueRoutes.js";
import planRoutes from "./routes/planRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import checkInRoutes from "./routes/checkInRoutes.js";
import clinicRoutes from "./routes/clinicRoutes.js";

const app = express();

const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174"
];

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true
}));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "CareTracker API" });
});

app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationRoutes);

app.use("/api/queue", queueRoutes);
app.use("/api", planRoutes);
app.use("/api", appointmentRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/checkins", checkInRoutes);
app.use("/api/clinic", clinicRoutes);

app.use((error, req, res, next) => {
  console.error(error);
  const status = error.status || 500;
  res.status(status).json({
    message: status === 500 ? "Internal server error" : error.message
  });
});

async function start() {
  await connectDatabase();
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => {
    console.log(`CareTracker API listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
