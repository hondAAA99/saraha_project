import { createClient } from "redis";
import { REDIS_URI } from "../../../config/config.services.js";

export const redisClient = createClient({
  url: REDIS_URI,
});

export async function checkRedisConnection() {
  try {
    await redisClient.connect();
    console.log("connected succeded to redis DataBase");
  } catch (err) {
    throw new Error("error when connect to Redis Data Base", { cause: 404 });
  }
}
