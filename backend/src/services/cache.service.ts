import { createClient, type RedisClientType } from "redis"
import logger from "../utils/logger"

const redisUrl = process.env.REDIS_URL

let client: RedisClientType | null = null

if (redisUrl || process.env.REDIS_HOST) {
  client = redisUrl
    ? createClient({ url: redisUrl })
    : createClient({
        socket: {
          host: process.env.REDIS_HOST,
          port: Number(process.env.REDIS_PORT || 6379),
        },
        password: process.env.REDIS_PASSWORD,
      })
  client.on("error", (error) => logger.error({ err: error }, "Redis client error"))
  client.connect().catch((error) => logger.error({ err: error }, "Redis connection failed"))
}

export const getCachedJson = async (key: string): Promise<unknown | null> => {
  if (!client?.isOpen) return null
  const value = await client.get(key)
  return value ? JSON.parse(value) : null
}

export const setCachedJson = async (key: string, value: unknown, ttlSeconds = 60): Promise<void> => {
  if (!client?.isOpen) return
  await client.set(key, JSON.stringify(value), { EX: ttlSeconds })
}

export const invalidateUserNoteCache = async (userId: string): Promise<void> => {
  if (!client?.isOpen) return

  const prefix = `notes:${userId}:`
  const keys: string[] = []
  for await (const key of client.scanIterator({ MATCH: `${prefix}*`, COUNT: 100 })) {
    keys.push(String(key))
  }
  if (keys.length > 0) await client.del(keys)
}

export const pingRedis = async (): Promise<boolean> => {
  if (!client?.isOpen) return false
  return (await client.ping()) === "PONG"
}
