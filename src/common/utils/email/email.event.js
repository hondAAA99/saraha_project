import { EventEmitter } from "node:events";
import { emailEnum } from "../../enum/emailEnum.js";

export const eventEmitter = new EventEmitter();

eventEmitter.on(emailEnum.sendEmail, async (fn) => {
  await fn();
});
