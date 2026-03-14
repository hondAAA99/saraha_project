// import { redisConnection } from "./redis.connection.js"; 

// export const setValue = async ({ key, value, ttl }) => {
//   try {
//     const data = typeof key == "string" ? value : JSON.stringify(value);
//     return ttl
//       ? await redisConnection.set(key, data, { EX: ttl })
//       : await redisConnection.set(key, data);
//   } catch (error) {
//     console.log("failed to set data to redis client", { cause: 404 });
//   }
// };
// export const getValue = async ({ key }) => {
//   try {
//     try {
//       return JSON.parse(await redisConnection.get(key));
//     } catch (error) {
//       return await redisConnection.get(key);
//     }
//   } catch (error) {
//     console.log("failed to get data from redis client", { cause: 404 });
//   }
// };
// export const updatevalue = async ({ key, value, ttl }) => {
//   try {
//     if (!exists(key)) return 0;
//     return await setValue({ key, value, ttl });
//   } catch (error) {
//     console.log("failed to update data to redis client", { cause: 404 });
//   }
// };
// export const exists = async ({ key }) => {
//   try {
//     return await redisConnection.exists(key);
//   } catch (error) {}
// };

// export const ttl = async ({ key, value, ttl }) => {
//   try {
//   } catch (error) {}
// };
// export const del = async ({ key, value, ttl }) => {
//   try {
//   } catch (error) {}
// };
