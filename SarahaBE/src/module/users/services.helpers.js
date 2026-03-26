import { v4 as uuidv4 } from "uuid";

export const findUser = async (filter = {}) => {
  let user = await DB.find({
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
