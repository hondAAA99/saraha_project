import { createClient } from "redis";
import { REDIS_URI } from "../../../config/env.services.js";

export const redisClient = createClient({
  service : 'google',
  url: REDIS_URI,
});


export const checkRedisConnection = async () => {
  try {

  await redisClient.connect();
  console.log("connected succeded to redis");
  } catch (err){
    console.log(err)
  }
};
