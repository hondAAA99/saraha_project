import { decodeUserAccesToken } from "../utils/securety/jwt.sevices.js";
import userModel from "../../DB/models/user.js";
import * as DB from "../../DB/DB.services.js";
import { TOKEN_PREFIX } from "../../../config/env.services.js";
import { invoketokensModel } from "../../DB/models/revokeTokens.js";

export const authenticate = async (req, res, next) => {
  let { authorization } = req.headers;

  let [prefix, token] = authorization.split(" ");

  if (prefix != TOKEN_PREFIX)
    throw new Error("invalide Token*1", { cuase: 400 });

  const decoded = decodeUserAccesToken(token);

  const { userId, jti } = decoded;

  let user = await DB.findUserById({ model: userModel, userId });
  if (!user) throw new Error("cannot find the user", { cause: 503 });

  if (user?.Credential?.getTime() > decoded.iat * 1000) {
    throw new Error("please login again", { cause: 304 });
  }
  const TokenExists = await DB.find({
    model: invoketokensModel,
    filter: {
      tokenId: jti,
    },
  });
  if (TokenExists) throw new Error("invalid token*2", { cause: 404 });

  // const revokeToken = await get(revoked_key({userId : decoded.userId , jti : decoded.jti}))

  // if (revokeToken){
  //   throw new Error("invalid token revoked");

  // }

  req.user = user;
  req.decoded = decoded;
  next();
};
