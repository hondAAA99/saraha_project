import express from "express";
import { DB_Connection } from "./DB/connection.js";
// import { redisConnection } from "./DB/redis/redis.connection.js";
import userRouter from "./module/users/user.controller.js";
import cors from "cors";
import { PORT, HOST } from "../config/env.services.js";
import { checkRedisConnection } from "./DB/redis/redis.connection.js";

const app = express();
const port = PORT;
const host = HOST;
const bootstrap = async () => {
  await DB_Connection(); 
  await checkRedisConnection() // redisConnection();
  app.use(cors(), express.json());

  // app.use("/uploads", express.static("uploads")); // ******************************
  app.use("/users", userRouter);

  app.get("/{*demo}", (req, res) => {
    res.send("Hello World!");
  });

  app.use((err, req, res, next) => {
    res.status(400).json({ message: err.message, stack: err.stack });
  });

  app.listen(port, host, () => {
    console.log(`app listening on http://${host}:${port}`);
  });
};
export { bootstrap };
