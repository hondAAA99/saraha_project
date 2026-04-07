import * as DB from "../../DB/DB.services.js";
import { hash, compare } from "../../common/utils/secuerity/hash.securety.js";
import userModel from "../../DB/models/user.js";
import response from "../../common/utils/successResponse/response.js";
import * as jwtServices from "../../common/utils/secuerity/jwt.sevices.js";
import { OAuth2Client } from "google-auth-library";
import {
  uploadFile,
  deleteFiles,
  deleteOneFile,
} from "../../common/utils/cloudinary.js";
import * as SECRET from "../../../config/config.services.js";
import {
  decrypt,
  encrypt,
} from "../../common/utils/secuerity/crypto.securety.js";
import fs from "node:fs";
import role from "../../common/enum/role.js";
import provider from "../../common/enum/provider.js";
import * as redis from "../../DB/redis/redis.services.js";
import { cacheSubject } from "../../common/enum/cacheSubject.js";
import {
  generateOTP,
  sendEMail,
} from "../../common/utils/email/email.service.js";
import {
  findUser,
  generateAccessAndRefreshTokens,
  deleteUploadedCoverAndProfilePicturesInDrive,
  sendEmail,
} from "./services.helpers.js";
import { v4 as uuidv4 } from "uuid";
import { emailEnum } from "../../common/enum/emailEnum.js";
import jwt from "jsonwebtoken";

export const signUp = async (req, res, next) => {
  const { userName, email, age, gender, phone, provider, password, role } =
    req.body;

  let profilePhoto = {},
    coverPhoto = [],
    gallery = [];

  try {
    sendEmail({ email, subject: emailEnum.confirmMail });

    (async () => {
      await redis.setvalue({
        key: redis.cacheKey({ subject: cacheSubject.userData, filter: email }),
        value: {
          userName,
          email,
          age,
          gender,
          provider,
          role,
          phone: encrypt(phone),
          password: hash(password),
          profilePhoto: [profilePhoto],
          coverPhoto,
          gallery,
        },
        ttl: 5 * 60,
      });
    })();

    const { public_id, secure_url, local, arrAttachmentsPathsOnCloud } =
      await (async function uploadProfileAndCoverPictures() {
        const { public_id, secure_url } = await uploadFile({
          folder: email,
          path: req.files?.attachment[0]?.path,
        });

        const arrAttachmentsPaths = [];
        for (let idx of req.files?.attachments) {
          arrAttachmentsPaths.push(idx.path);
        }
        const arrAttachmentsPathsOnCloud = [];
        for (let key of arrAttachmentsPaths) {
          const { secure_url, public_id } = await uploadFile({
            folder: email,
            path: key,
          });
          arrAttachmentsPathsOnCloud.push({
            secure_url,
            public_id,
            local: key,
          });
        }

        return {
          public_id,
          secure_url,
          local: req.files?.attachment[0]?.path,
          arrAttachmentsPathsOnCloud,
        };
      })();

    profilePhoto = {
      secure_url: secure_url,
      public_id: public_id,
      local: local,
    };
    coverPhoto = arrAttachmentsPathsOnCloud;
    gallery = [
      {
        profilePhoto: profilePhoto,
        coverPhoto,
      },
    ];

    response(res, 201, {
      msg: "please confirm your email",
    });
  } catch (err) {
    deleteUploadedCoverAndProfilePicturesInDrive(gallery);
    throw new Error(err.stack, { cause: 501 });
  }
};

export const signUpWithGoogle = async (req, res, next) => {
  const { idToken } = req.body;

  const client = new OAuth2Client();

  const verify = await client.verifyIdToken({
    idToken,
    audience: SECRET.AUDIENCE,
  });

  const payload = verify.getPayload();

  const { name, email, email_verfied, picture } = payload;

  let user = await DB.find(userModel, { email });

  if (!user) {
    user = await DB.create(userModel, {
      name,
      email,
      picture,
      confirmed: email_verfied,
      provider: provider.google,
    });
  }

  if (user.provider == provider.system)
    throw new Error("please sign up by the system");

  const token = signToken(user.id);
  response(res, 201, { token });
};

export const logIn = async (req, res, next) => {
  const { email, password } = req.body;

  await (async function chechBlockedUsers() {
    const blockedLoginTTl = await redis.keyTtl({
      key: redis.cacheKey({
        subject: cacheSubject.blockedLogin,
        filter: email,
      }),
    });
    if (blockedLoginTTl > 0) {
      throw new Error(
        `please wait for ${blockedLoginTTl} untill the next login`,
        { cause: 404 },
      );
    }
  })();

  let CachedloginAttempts = await (async function chechCachedattempts() {
    let CachedloginAttempts = await redis.getvalue({
      key: redis.cacheKey({
        subject: cacheSubject.loginAttempts,
        filter: email,
      }),
    });

    if (!CachedloginAttempts) {
      CachedloginAttempts = await redis.setvalue({
        key: redis.cacheKey({
          subject: cacheSubject.loginAttempts,
          filter: email,
        }),
        value: 0,
        ttl: 60 * 5,
      });
    }

    return CachedloginAttempts;
  })();

  CachedloginAttempts =
    await (async function incrmentTheNumberOfLogInAttempts() {
      return await redis.incrValue({
        key: redis.cacheKey({
          subject: cacheSubject.loginAttempts,
          filter: email,
        }),
      });
    })();

  await (async function chechTheMaxNumberOfLoginAttempts() {
    if (CachedloginAttempts == 5) {
      await redis.setvalue({
        key: redis.cacheKey({
          subject: cacheSubject.blockedLogin,
          filter: email,
        }),
        value: 1,
        ttl: 60 * 5,
      });
    }
  })();

  const user = await (async function findUserAndChechPassword() {
    const user = await findUser({
      email,
      confirmed: {
        $exists: true,
      },
    });

    if (!user) throw new Error("user does not exists", { cause: 405 });
    if (
      !compare({
        plainText: password,
        hashedText: user.password,
      })
    ) {
      throw new Error("invalid password", { cause: 400 });
    }
    return user;
  })();
  const { accessToken, refreshToken } = generateAccessAndRefreshTokens(user);
  return response(res, 201, { accessToken, refreshToken });
};

export const getProfile = async (req, res, next) => {
  const { firstName, lastName, email, gender, role } = req.user;
  response(res, 201, {
    firstName,
    lastName,
    email,
    gender,
    role,
  });
};

export const getAccessToken = async (req, res, next) => {
  let { authorization } = req.headers;

  let [prefix, token] = authorization.split(" ");

  if (prefix != SECRET.TOKEN_PREFIX)
    throw new Error("invalide Token", { cuase: 400 });

  let { userId, userRole } = jwtServices.decodeUserRefreshToken(token);

  let accessToken = jwtServices.genToken({
    data: {
      userId,
      userRole,
    },
    secret:
      userRole == role.user
        ? SECRET.SECRET_USER_ACCESS_TOKEN
        : SECRET.SECRET_ADMIN_ACCESS_TOKEN,
    opts: {
      expiresIn: "5m",
    },
  });

  response(res, 201, { accessToken });
};

export const shareProfile = async (req, res, next) => {
  const { userId } = req.params;

  const user = await DB.findUserById({
    model: userModel,
    userId,
  });

  if (!user) throw new Error("user not found", { cause: 404 });
  user.countSearch++;
  user.save();
  let decryptedPhoneNumber = decrypt(user.phone);

  response(res, 201, {
    userName: user.userName,
    email: user.email,
    phone: decryptedPhoneNumber,
    gender: user.gender,
  });
};

export const updateUser = async (req, res, next) => {
  const { firstName, lastName, gender, phone, age } = req.body;
  const { _id } = req.user;
  const decryptedPhoneNumber = phone ? encrypt(phone) : undefined;
  const update = {
    firstName,
    lastName,
    gender,
    phone: decryptedPhoneNumber,
    age,
  };
  const updatedUser = await DB.findByIdAndUpdate({
    model: userModel,
    id: _id.toString(),
    update,
    options: {
      select: "firstName lastName gender phone age -_id",
      returnDocument: "after",
    },
  });

  updatedUser.phone = decrypt(updatedUser.phone);

  response(res, 201, { updatedUser });
};

export const updatePassword = async (req, res, next) => {
  const { oldPassword, newPassword } = req.body;
  const user = req.user;

  const checkOldPassword = compare({
    plainText: oldPassword,
    hashedText: user.password,
  });

  if (!checkOldPassword) {
    throw new Error("old passwords doesn't match", { cause: 403 });
  }

  const newUser = await DB.findAndUpdate({
    model: userModel,
    id: user.id,
    update: { password: hash(newPassword) },
    options: { new: true },
  });

  response(res, 201, { data: "password changed sucessfully" });
};

export const logout = async (req, res, next) => {
  let { flag } = req.query;
  const user = req.user;
  if (flag == "all") {
    try {
      user.Credential = Date.now();
      // await DB.findOneAndDelete({ model: invoketokensModel , filter : req.decoded.jti });
      req.user.save();
      await redis.deleteKey(
        redis.cacheKey({ subject: cacheSubject.revokeToken, filter: user.id }),
      );
    } catch (err) {
      throw new Error("error in logging out from all dvices", { cause: 403 });
    }
  } else {
    try {
      // const invokeToken = await DB.create({
      //   model: invoketokensModel,
      //   data: {
      //     tokenId: req.decoded.jti,
      //     userId: req.user.id.toString(),
      //     expireAt: new Date(req.decoded.exp * 1000),
      //   },
      // });
      await redis.setvalue({
        key: redis.cacheKey({
          subject: cacheSubject.revokeToken,
          filter: user.id,
        }),
        value: req.token,
        ttl: req.decoded.exp - Math.floor(Date.now() / 1000),
      });
    } catch (err) {
      throw new Error("error in logging out from one dvices", { cause: 403 });
    }
    response(res, 201, { msg: "logout succeded" });
  }
};

export const countSearch = async (req, res, next) => {
  const { userId } = req.params;
  const { countSearch } = await DB.findUserById({ model: userModel, userId });
  response(res, 201, { countSearch });
};

export const updateProfilePicture = async (req, res, next) => {
  const { path } = req.file;
  const { user } = req;
  // upload to cloud
  const { secure_url, public_id } = await uploadFile({
    folder: user.email,
    path: path,
  });

  // store in DB
  user.gallery.push({
    profilePhoto: {
      secure_url,
      public_id,
      local: path,
    },
  });
  user.save();

  const result = await DB.findAndUpdate({
    model: userModel,
    id: user.id,
    update: {
      profilePhoto: {
        secure_url,
        public_id,
      },
    },
    options: {
      returnDocument: "after",
    },
  });

  response(res, 201, { msg: "operation sucessded" });
};

export const deleteProfilePhoto = async (req, res, next) => {
  const { user } = req;

  try {
    // remove from drive
    fs.unlinkSync(user.profilePhoto[0].local);
    // remove from cloud
    deleteFiles([user.profilePhoto[0].public_id]);
    // remove from DB
    const result = await DB.findAndUpdate({
      model: userModel,
      id: user.id,
      update: {
        profilePhoto: new Array(),
      },
      options: {
        returnDocument: "after",
      },
    }); // remove  profilePhoto
    response(res, 201, { msg: "operation succeded" });
  } catch (err) {
    throw new Error("there is no files to delete", { cause: 403 });
  }
};

export const updateCoverPicture = async (req, res, next) => {
  try {
    const attachments = req.files;
    const attachmentsLength = attachments.length;
    const { user } = req;
    if (user.coverPhoto.length == 2) {
      throw new Error(
        "1*you do not have storage for cover pictures in your profile",
        { cause: 401 },
      );
    }
    if (user.coverPhoto.length == 1 && attachmentsLength > 1) {
      throw new Error(
        "2*you do not have storage for cover pictures in your profile",
        { cause: 401 },
      );
    }
    // add to cloud

    const arrAttachmentsPaths = [];
    for (let idx of attachments) {
      arrAttachmentsPaths.push(idx.path);
    }
    const arrAttachmentsPathsOnCloud = [];
    for (let key of arrAttachmentsPaths) {
      const { secure_url, public_id } = await uploadFile({
        folder: user.email,
        path: key,
      });
      arrAttachmentsPathsOnCloud.push({
        secure_url,
        public_id,
        local: key,
      });
    }

    // add to DB
    user.coverPhoto.push(arrAttachmentsPathsOnCloud);
    user.save();

    response(res, 201, { msg: "operation Succeded" });
  } catch (err) {
    rollingBackUploadingToDrive(req.files);
    throw new Error(`${err.message} failed to upload cover photos`);
  }
};

export const deleteCoverPhotos = async (req, res, next) => {
  try {
    const { user } = req;
    for (let key of user.coverPhoto[0]) {
      // remove from drive
      fs.unlinkSync(key.local);
      // remove from cloud
      deleteOneFile(key.public_id);
    }
    // remove from DB
    DB.findAndUpdate({
      model: userModel,
      id: user.id,
      update: {
        coverPhoto: [],
      },
      option: {
        returnDocumment: "after",
      },
    });
    response(res, 201, { msg: "operation succeded" });
  } catch (err) {
    throw new Error("deleting cover pictures failed", { caused: 401 });
  }
};

export const confirmMail = async (req, res, next) => {
  const { email, otp } = req.body;

  const CachedOtp = await redis.getvalue({
    key: redis.cacheKey({
      subject: cacheSubject.otp,
      filter: `${email}::${emailEnum.confirmMail}`,
    }),
  });
  if (!CachedOtp) throw new Error("otp expired", { cause: 402 });

  if (!compare({ plainText: otp, hashedText: CachedOtp })) {
    throw new Error("incorrect otp", { cause: 403 });
  }

  const data = await redis.getvalue({
    key: redis.cacheKey({ subject: cacheSubject.userData, filter: email }),
  });
  data.confirmed = true;
  const user = await DB.create({
    model: userModel,
    data,
  });

  await redis.deleteKey(
    redis.cacheKey({ filter: email, subject: cacheSubject.otp }),
  );
  await redis.deleteKey(
    redis.cacheKey({ filter: email, subject: cacheSubject.otpAttempts }),
  );
  await redis.deleteKey(
    redis.cacheKey({ filter: email, subject: cacheSubject.userData }),
  );
  response(res, 201, { msg: "email confirmed" });
};

export const resendOtp = async (req, res, next) => {
  const { email } = req;

  const user = await DB.find({
    model: userModel,
    filter: {
      email,
      confirmed: { $exists: false },
      provider: provider.system,
    },
  });

  if (!user) throw new Error("user not found", { cause: 402 });

  await sendEmail(email);

  response(res, 201, { msg: "email sent" });
};

export const forgetPassword = async (req, res, next) => {
  const { email } = req.body;
  const user = DB.find({
    model: userModel,
    filter: { email, confirmed: { $exists: true } },
  });
  if (!user) {
    throw new Error("user does not exists");
  }
  sendEmail({ email, subject: emailEnum.forgetPassword });
  response(res, 201, { msg: "otp has sent" });
};

export const resetPassword = async (req, res, next) => {
  const { email, password, otp } = req.body;
  const CachedOtp = await redis.getvalue({
    key: redis.getOtp({ email, subject: emailEnum.forgetPassword }),
  });
  if (!CachedOtp) {
    throw new Error("otp expired", { cause: 404 });
  }
  if (!compare({ plainText: otp, hashedText: CachedOtp })) {
    throw new Error("incorrect otp", { cause: 404 });
  }
  const user = await DB.findAndUpdate({
    filter: { email, confirmed: { $exists: true } },
    update: { password: hash(password) },
    options: { returnDocument: "before" },
  });

  if (!user) {
    throw new Error("the user is not exsits", { cause: 404 });
  }
  await redis.deleteKey(
    redis.getOtp({ email, subject: emailEnum.forgetPassword }),
  );
  response(res, 201, { user });
};

// *******************************
// export const enableTwoStepVerifction = async (req, res, next) => {
//   const { email, otp } = req.body;
//   const CachedOtp = await redis.getvalue({
//     key: redis.getOtp(email),
//   });

//   if (!CachedOtp) {
//     throw new Error("otp expired", { cause: 406 });
//   }

//   if (! otp == decrypt(CachedOtp)) {
//     throw new Error("invalid otp", { cause: 403 });
//   }

//   const user = await DB.findAndUpdate({
//     model: userModel,
//     filter: {
//       email,
//       confirm: { exists: true },
//       provider: provider.system,
//     },
//     update: {
//       twoStepVerfiction: true,
//     },
//   });

//   response(res, 201, { msg: "two step verifction enabled" });
// };

export const genOneTimeAccessLink = async (req, res, next) => {
  const { email } = req.body;
  if (!email) {
    throw new Error("please make sure to send the email information");
  }
  const user = await DB.find({
    model: userModel,
    filter: { email },
  });
  if (!user) throw new Error("user does not exists", { cause: 400 });
  const accessToken = jwtServices.genToken({
    data: {
      userId: user.id,
      email: user.email,
      jti: uuidv4(),
    },
    secret: SECRET.MAGIC_LINK_SECRET,
    opts: {
      expiresIn: "10m",
    },
  });
  const magicLink = `http://${SECRET.HOST}:${SECRET.PORT}/users/validateMagicLinkAndPassword/${accessToken}`;
  await redis.setvalue({
    key: redis.cacheKey({ filter: email, subject: emailEnum.magicLink }),
    value: accessToken,
    ttl: 60 * 5,
  });
  await sendEMail({
    to: email,
    subject: emailEnum.OneTimeAccessLink,
    text: magicLink,
  });
  response(res, 201, { msg: "email sent" });
};

export const validateMagicLinkAndPassword = async (req, res, next) => {
  const { accessToken } = req.params;
  const { password } = req.body;
  const decoded = jwt.verify(accessToken, SECRET.MAGIC_LINK_SECRET);

  const user = await DB.findUserById({
    model: userModel,
    userId: decoded.userId,
  });

  if (!user) throw new Error("user not exsits", { cause: 402 });

  let cachedToken = await redis.getvalue({
    key: redis.cacheKey({ filter: user.email, subject: emailEnum.magicLink }),
  });

  if (!cachedToken) throw new Error("token expired", { cause: 403 });

  const cachedTokenDecoded = jwt.verify(
    cachedToken,
    SECRET.MAGIC_LINK_SECRET,
    (err, decoded) => {
      if (err) throw new Error("token is not valid or expired", { cause: 404 });
      return decoded;
    },
  );

  if (cachedTokenDecoded.userId != decoded.userId)
    throw new Error("access denied", { cause: 304 });

  await DB.findByIdAndUpdate({
    model: userModel,
    id: user.id,
    update: {
      password: hash(password),
    },
    options: {
      returnDocument: "after",
    },
  });

  response(res, 201, { msg: "password updated" });
};
