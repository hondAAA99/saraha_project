import express from "express";
import { DB_Connection } from "./DB/connection.js";
import userRouter from "./module/users/user.controller.js";
import { messageRouter } from "./module/message/message.controller.js";
import cors from "cors";
import { PORT, HOST } from "../config/config.services.js";
import { corsOptions } from "./common/middleWare/corsOptions..js";
import { checkRedisConnection } from "./DB/redis/redis.connection.js";
import helmet from "helmet";
import { limiter } from "./common/middleWare/rate-limit.js";
import { cronJobDeleteUnconfirmedUsers } from "./common/utils/cronJob.js";
const app = express({ strict: true, mergeParams: true, caseSensitive: true });
const port = PORT;
const host = HOST;

const bootstrap = async () => {
  await DB_Connection();
  await checkRedisConnection();
  cronJobDeleteUnconfirmedUsers();
  app.use(cors(corsOptions), limiter, helmet(), express.json());

  app.use("/users", userRouter);
  app.use("/message", messageRouter);

  app.get("/{*demo}", (req, res) => {
    res.send("Hello to saraha project!");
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
