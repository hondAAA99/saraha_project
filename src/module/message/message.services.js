import * as DB from "../../DB/DB.services.js";
import { messageModel } from "../../DB/models/message.js";
import userModel from "../../DB/models/user.js";
import response from "../../common/utils/successResponse/response.js";

export const sendMessage = async (req, res, next) => {
  const { content, userId } = req.body;
  const attachments = req.files?.attachments;
  const user = await DB.findUserById({
    model: userModel,
    userId,
  });
  if (!user) {
    throw new Error("user in not exists", { cause: 404 });
  }
  const arr_attachments = [];
  if (attachments) {
    if (attachments.length > 0) {
      for (let idx of attachments[0]) {
        arr_attachments.push({
          local: idx.path,
        });
      }
    }
  }

  await DB.create({
    model: messageModel,
    data: {
      attachments: arr_attachments,
      content,
      userId,
    },
  });

  response(res, 201, { msg: "message sent" });
};

export const getMessage = async (req, res, next) => {
  const { messageId } = req.params;
  const { _id } = req.user;

  const message = await DB.find({
    model: messageModel,
    filter: { userId: _id, _id: messageId },
    option: { select: "content" },
  });
  if (!message) {
    throw new Error("message not found", { cause: 403 });
  }

  response(res, 201, { message });
};

export const getAllMessages = async (req, res, next) => {
  const { _id } = req.user;

  const messages = await DB.findAll({
    model: messageModel,
    filter: { userId: _id },
    option: { select: "content" },
  });

  response(res, 201, { messages });
};
