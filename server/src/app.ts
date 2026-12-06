import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { dbConnection } from "./config/database.js";

// Import Routes
import examRoutes from "./routes/examRoutes.js";
import sectionRoutes from "./routes/sectionRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import adRoutes from "./routes/adRoutes.js";
import { initAdCleanup } from "./utils/adCleanup.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";

const app = express();

// Security headers
app.use(helmet());

// CORS - restrict to configured frontend origin(s)
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));

// Basic rate limiting for all API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", apiLimiter);

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/users/auth", authLimiter);

// Initialize background tasks
initAdCleanup();

app.use(async (req, res, next) => {
  try {
    await dbConnection();
    next();
  } catch (error) {
    res.status(503).json({ error: "Database connection failed" });
  }
});

app.use("/api/exams", examRoutes);
app.use("/api/sections", sectionRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/users", userRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/ads", adRoutes);

app.get("/api/health", (req, res) => res.send("System Online"));

// Error handler (must be last)
app.use(errorMiddleware);

export default app;
