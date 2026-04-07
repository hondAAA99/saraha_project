import { rateLimit } from "express-rate-limit";

export const limiter = rateLimit({
  windowMs: 60 * 5 * 1000,
  limit: 5,
  statusCode: 400,
  message: "<h1>you are being blocked for 15 minutes</h1>",
});
