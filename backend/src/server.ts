import dotenv from "dotenv"
dotenv.config()

import mongoose from "mongoose"
import app from "./app"
import logger from "./utils/logger"



const PORT = process.env.PORT || 4000
const buildMongoUri = (): string => {
  const { MONGO_HOST, MONGO_DATABASE, MONGO_USERNAME, MONGO_PASSWORD } = process.env
  if (!MONGO_HOST || !MONGO_DATABASE || !MONGO_USERNAME || !MONGO_PASSWORD) return ""

  const port = process.env.MONGO_PORT || "27017"
  const authSource = process.env.MONGO_AUTH_SOURCE || "admin"
  return `mongodb://${encodeURIComponent(MONGO_USERNAME)}:${encodeURIComponent(MONGO_PASSWORD)}@${MONGO_HOST}:${port}/${encodeURIComponent(MONGO_DATABASE)}?authSource=${encodeURIComponent(authSource)}`
}
const MONGO_URI = process.env.MONGO_URI || buildMongoUri()

// Start server
const startServer = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error("MONGO_URI is missing in environment variables.")
    }

    await mongoose.connect(MONGO_URI)
    logger.info("✅ Connected to MongoDB")

    app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`)
    })
  } catch (error) {
    console.error("❌ Failed to start server:", error)
    logger.error({ err: error }, "Auth middleware error")

    process.exit(1)
  }
}

startServer()
