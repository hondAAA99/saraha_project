import { Router } from "express";
import { uploadLocal } from "../../common/middleWare/multer.js";
import fileExt from "../../common/enum/fileExt.js";
import { validateMiddleWare } from "../../common/middleWare/validation.js";
import { sendMessageSchema } from "./messages.schema.js";
import { getAllMessages, getMessage, sendMessage } from "./message.services.js";
import { authenticate } from "../../common/middleWare/authentication.js";

export const messageRouter = Router();

messageRouter.post(
  "/send-message",
  uploadLocal({ customPath: "messages", customTypes: fileExt.image }).array(
    "attachments",
    3,
  ),
  validateMiddleWare(sendMessageSchema),
  sendMessage,
);

messageRouter.post(
  "/get-messages",
  authenticate,
  validateMiddleWare(sendMessageSchema),
  getMessage,
);

messageRouter.post(
  "/get-messages",
  authenticate,
  getAllMessages,
);
