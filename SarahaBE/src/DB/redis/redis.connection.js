import { createClient } from "redis";
import { REDIS_URI } from "../../../config/env.services.js";

export const redisClient = createClient({
  url: REDIS_URI,
});

export function checkRedisConnection() {
  try {
    redisClient.connect();
    console.log("connected succeded to redis DataBase");
  } catch (err) {
    console.log(err);
    throw new Error("error when connect to Redis Data Base", { cause: 404 });
  }
}
