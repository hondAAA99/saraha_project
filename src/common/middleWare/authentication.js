import { decodeUserAccesToken } from "../utils/secuerity/jwt.sevices.js";
import userModel from "../../DB/models/user.js";
import * as DB from "../../DB/DB.services.js";
import { TOKEN_PREFIX } from "../../../config/config.services.js";
import { invoketokensModel } from "../../DB/models/revokeTokens.js";
import * as redis from "../../DB/redis/redis.services.js";
import { cacheSubject } from "../../common/enum/cacheSubject.js";

export const authenticate = async (req, res, next) => {
  let authorization = req.headers.authorization || req.params.accessToken;

  let [prefix, token] = authorization.split(" ");

  if (prefix != TOKEN_PREFIX)
    throw new Error("invalide Token*1", { cuase: 400 });

  const decoded = decodeUserAccesToken(token);

  const { userId, jti } = decoded;

  let user = await DB.findUserById({ model: userModel, userId });
  if (!user) throw new Error("cannot find the user", { cause: 503 });
  if (user.Credential && user.Credential.getTime() > decoded.iat * 1000) {
    throw new Error("token expired", { cause: 304 });
  }

  const tokenExists = await redis.getvalue({
    key: redis.cacheKey({ subject: cacheSubject.revokeToken, filter: user.id }),
  });

  if (tokenExists) throw new Error("token expired", { cause: 502 });

  // const TokenExists = await DB.find({
  //   model: invoketokensModel,
  //   filter: {
  //     tokenId: jti,
  //   },
  // });
  // if (TokenExists) throw new Error("invalid token*2", { cause: 404 });

  req.user = user;
  req.decoded = decoded;
  req.token = token;
  next();
};
