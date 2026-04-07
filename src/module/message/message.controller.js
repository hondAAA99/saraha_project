import { Router } from "express";
import { uploadLocal } from "../../common/middleWare/multer.js";
import fileExt from "../../common/enum/fileExt.js";
import { validateMiddleWare } from "../../common/middleWare/validation.js";
import { sendMessageSchema, getAllMessagesShema } from "./messages.schema.js";
import { getAllMessages, getMessage, sendMessage } from "./message.services.js";
import { authenticate } from "../../common/middleWare/authentication.js";
import { checkEmail } from "../../common/middleWare/checkEmail.js";
import { multerFilePath } from "../../common/enum/multerFilePaths.js";

export const messageRouter = Router();
messageRouter.get("/", authenticate, getAllMessages);

messageRouter.post(
  "/send-message",
  uploadLocal({
    customPath: multerFilePath.messages,
    customTypes: fileExt.image,
  }).array("attachments", 3),
  validateMiddleWare(sendMessageSchema),
  sendMessage,
);

messageRouter.get(
  "/get-message/:messageId",
  authenticate,
  validateMiddleWare(getAllMessagesShema),
  getMessage,
);
