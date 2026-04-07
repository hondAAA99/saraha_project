import Joi from "joi";
import { generalRuls } from "../../common/utils/validationRules.js";

export const sendMessageSchema = Joi.object({
  body: Joi.object({
    content: generalRuls.content.required(),
    userId: generalRuls.userId.required(),
    attachments: generalRuls.files,
  }),
}).required();

export const getAllMessagesShema = Joi.object({
  params: Joi.object({
    messageId: generalRuls.userId.required(),
  }),
}).required();
