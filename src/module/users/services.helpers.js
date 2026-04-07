import { v4 as uuidv4 } from "uuid";
import userModel from "../../DB/models/user.js";
import * as DB from "../../DB/DB.services.js";
import * as jwtServices from "../../common/utils/secuerity/jwt.sevices.js";
import * as SECRET from "../../../config/config.services.js";
import * as redis from "../../DB/redis/redis.services.js";
import { sendEMail } from "../../common/utils/email/email.service.js";
import { emailTemplate } from "../../common/utils/email/emailTemplate.js";
import { emailEnum } from "../../common/enum/emailEnum.js";
import { eventEmitter } from "../../common/utils/email/email.event.js";
import { hash } from "../../common/utils/secuerity/hash.securety.js";
import { generateOTP } from "../../common/utils/email/email.service.js";
import { cacheSubject } from "../../common/enum/cacheSubject.js";
import { unlinkSync } from "node:fs";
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
      jti: uuidv4()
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

export function deleteUploadedCoverAndProfilePicturesInDrive(gallery) {
  unlinkSync(gallery[0]?.profilePhoto?.local);
  for (const key of gallery[0]?.coverPhoto) {
    unlinkSync(key.local);
  }
}

export async function sendEmail({ email, subject }) {
  const blockedOTP = await redis.getvalue({
    key: redis.cacheKey({ subject: cacheSubject.otpBlock, filter: email }),
  });
  if (blockedOTP > 0) {
    throw new Error("your requests being blocked for 1 minute please wait", {
      cause: 403,
    });
  }

  const attempts = await redis.getvalue({
    key: redis.cacheKey({ subject: cacheSubject.otpAttempts, filter: email }),
  });
  if (!attempts) {
    await redis.setvalue({
      key: redis.cacheKey({ subject: cacheSubject.otpAttempts, filter: email }),
      value: 0,
      ttl: 60 * 5,
    });
  }

  if (attempts > 3) {
    await redis.setvalue({
      key: redis.cacheKey({ subject: cacheSubject.otpBlock, filter: email }),
      value: 1,
      ttl: 60 * 5,
    });
    return new Error(`you cannot resend otp before 60 seconds`);
  }

  eventEmitter.emit(emailEnum.sendEmail, async () => {
    const otp = generateOTP().toString();
    await sendEMail({
      to: email,
      subject,
      html: emailTemplate(otp),
    });

    await redis.setvalue({
      key: redis.cacheKey({
        subject: cacheSubject.otp,
        filter: `${email}::${subject}`,
      }),
      value: hash(otp),
      ttl: 60 * 5,
    });

    await redis.incrValue({
      key: redis.cacheKey({ subject: cacheSubject.otpAttempts, filter: email }),
    });
  });
}
