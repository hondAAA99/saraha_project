import { v4 as uuidv4 } from "uuid";
import userModel from "../../DB/models/user.js";
import * as DB from "../../DB/DB.services.js";
import * as jwtServices from "../../common/utils/secuerity/jwt.sevices.js";
import * as SECRET from "../../../config/env.services.js";

export const findUser = async (filter = {}) => {
  const user = await DB.find({
    model: userModel,
    filter,
  });

  return user;
};

export function generateAccessAndRefreshTokens(user) {
  let accessToken = jwtServices.genToken({
    data: {
      userId: user._id.toString(),
      userRole: user.role,
      jti: uuidv4(),
    },
    secret: SECRET.SECRET_USER_ACCESS_TOKEN,
    opts: {
      expiresIn: "5m",
    },
  });

  let refreshToken = jwtServices.genToken({
    data: {
      userId: user._id.toString(),
      userRole: user.role,
      jti: uuidv4(),
    },
    secret: SECRET.SECRET_USER_REFRESH_TOKEN,
    opts: {
      expiresIn: "10d",
    },
  });

  return { accessToken, refreshToken };
}

export function deleteUploadedCoverAndProfilePicturesInDrive(files = []) {
  for (const key of files) {
    fs.unlinkSync(key.local);
  }
}
