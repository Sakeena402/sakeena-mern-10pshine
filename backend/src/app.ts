import dotenv from "dotenv";
dotenv.config();

import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import path from "path"
import mongoose from "mongoose"
import authRoutes from "./routes/auth.routes"
import userRoutes from "./routes/user.routes"

import { errorMiddleware } from "./middlewares/error.middleware"
import noteRoutes from "./routes/note.routes";
import { pingRedis } from "./services/cache.service"

const app = express()

// Middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
)

// Routes
app.use("/api/auth", authRoutes)
app.use("/api/users", userRoutes)
app.use("/api/notes", noteRoutes)


// Health check
app.get("/health", async (req, res) => {
  const mongoOk = mongoose.connection.readyState === 1
  let redisOk = false
  try {
    redisOk = await pingRedis()
  } catch {
    redisOk = false
  }

  const healthy = mongoOk && redisOk
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    mongo: mongoOk ? "ok" : "unavailable",
    redis: redisOk ? "ok" : "unavailable",
  })
})

const frontendDir = process.env.FRONTEND_DIST_DIR
if (frontendDir) {
  app.use(express.static(frontendDir))
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next()
    if (req.path.startsWith("/api") || req.path === "/health") return next()
    res.sendFile(path.join(frontendDir, "index.html"), (error) => {
      if (error) next(error)
    })
  })
}

// Error handling
app.use(errorMiddleware)

export default app
