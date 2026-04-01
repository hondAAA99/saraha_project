import express from "express";
import { DB_Connection } from "./DB/connection.js";
// import { redisConnection } from "./DB/redis/redis.connection.js";
import userRouter from "./module/users/user.controller.js";
import { messageRouter } from "./module/message/message.controller.js";
import cors from "cors";
import { PORT, HOST, WHITE_LIST } from "../config/config.services.js";
import { checkRedisConnection } from "./DB/redis/redis.connection.js";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

const app = express({ strict: true, mergeParams: true, caseSensitive: true });
const port = PORT;
const host = HOST;
const whiteList = WHITE_LIST?.split(",") || [];
const corsOptions = {
  origin: function (origin, callback) {
    if ([...whiteList, undefined].includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("you are not allowed to access this apis"));
  },
};

const bootstrap = async () => {
  const limiter = rateLimit({
    windowMs: 60 * 15 * 1000,
    limit: 5,
    statusCode: 400,
    message: "<h1>you are being blocked for 15 minutes</h1>",
  });
  await DB_Connection();
  await checkRedisConnection(); // redisConnection();
  app.use(cors(corsOptions), helmet, express.json());

  app.use("/users", userRouter);
  app.use("/message", messageRouter);

  app.get("/{*demo}", (req, res) => {
    res.send("Hello World!");
  });

  app.use((err, req, res, next) => {
    console.log(err);
    res.status(400).json({ message: err.message, stack: err.stack });
  });

  app.listen(port, host, () => {
    console.log(`app listening on http://${host}:${port}`);
  });
};
export { bootstrap };
