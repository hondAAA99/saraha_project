import { WHITE_LIST } from "../../../config/config.services.js";

const whiteList = WHITE_LIST?.split(",") || [];
export const corsOptions = {
  origin: function (origin, callback) {
    if ([...whiteList, undefined].includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("you are not allowed to access this apis"));
  },
};
