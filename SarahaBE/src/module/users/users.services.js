import * as DB from "../../DB/DB.services.js";
import { hash, compare } from "../../common/utils/secuerity/hash.securety.js";
import userModel from "../../DB/models/user.js";
import { create } from "../../DB/DB.services.js";
import response from "../../common/utils/successResponse/response.js";
import * as jwtServices from "../../common/utils/secuerity/jwt.sevices.js";
import { OAuth2Client } from "google-auth-library";
import {
  uploadFile,
  deleteFiles,
  deleteOneFile,
} from "../../common/utils/cloudinary.js";
import * as SECRET from "../../../config/env.services.js";
import {
  decrypt,
  encrypt,
} from "../../common/utils/secuerity/crypto.securety.js";
import fs from "node:fs";
import gender from "../../common/enum/gender.js";
import role from "../../common/enum/role.js";
import provider from "../../common/enum/provider.js";
import { invoketokensModel } from "../../DB/models/revokeTokens.js";
import * as redis from "../../DB/redis/redis.services.js";
import {
  generateOTP,
  sendEMail,
} from "../../common/utils/email/email.service.js";
import {
  findUser,
  generateAccessAndRefreshTokens,
  deleteUploadedCoverAndProfilePicturesInDrive,
} from "./services.helpers.js";

export const signUp = async (req, res, next) => {
  try {
    const { userName, email, age, gender, phone, provider, password, role } =
      req.body;

    // attachment;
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

    const profilePhoto = {
      secure_url: secure_url || null,
      public_id: public_id || null,
      local: local || null,
    };
    const coverPhoto = arrAttachmentsPathsOnCloud || null;
    const gallery = [
      {
        profilePhoto: profilePhoto || null,
        coverPhoto: coverPhoto || null,
      },
    ];

    const otp = generateOTP();
    (async function sendConfirmationOTPToUser() {
      await sendEMail({
        to: email,
        subject: "sign up to saraha app",
        text: `your otp is ${otp}`,
        // html: "<h1>welcome to Saraha app</h1>",
      });
    })();

    (async function cacheUserOtp(params) {
      await redis.setvalue({
        key: redis.getOtp(email),
        value: encrypt(otp.toString()),
        ttl: 60 * 10,
      });
    })();

    (async function cacheSignUpAttempt() {
      await redis.setvalue({
        key: redis.OTPAttempts({ email }),
        value: 1,
        ttl: 60 * 10,
      });
    })();

    (async function cacheUserData() {
      await redis.setvalue({
        key: redis.getUserData({ email }),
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
        ttl: 10 * 60,
      });
    })();

    response(res, 201, {
      msg: "please confirm your email",
    });
  } catch (err) {
    console.log(err);
    // fs.unlinkSync(profilePhoto?.local);
    // deleteUploadedCoverAndProfilePicturesInDrive(arrAttachmentsPathsOnCloud);
    throw new Error(err.message, { cause: 501 });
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

  (async function chechBlockedUsers() {
    const blockedLoginTTl = await redis.ttl(
      await redis.blockedLogin({ email }),
    );

    if (blockedLoginTTl > 0) {
      throw new Error(
        `please wait for ${blockedLoginTTl} untill the next login`,
      );
    }
  })();

  const CachedloginAttempts = (async function chechCachedattempts() {
    const CachedloginAttempts = await redis.getvalue({
      key: redis.loginAttempts({ email }),
    });

    if (!CachedloginAttempts) {
      CachedloginAttempts = await redis.setvalue({
        key: redis.loginAttempts({ email }),
        value: 0,
        ttl: 60 * 5,
      });
    }

    return CachedloginAttempts;
  })();

  (async function incrmentTheNumberOfLogInAttempts(params) {
    await redis.incrValue({
      key: redis.loginAttempts({ email }),
    });
  })();

  (async function chechTheMaxNumberOfLoginAttempts(params) {
    if (CachedloginAttempts > 5) {
      await redis.setvalue({
        key: redis.blockedLogin({ email }),
        value: 1,
        ttl: 60 * 5,
      });
      throw new Error(
        "you have been blocked for 5min please wait untill the next login",
        { cause: 403 },
      );
    }
  })();

  const user = (async function findUserAndChechPassword() {
    const { user } = await findUser({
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

  if (user.twoStepVerfiction == true) {
    (async function sentloginConfirmtionMailToUser() {
      const otp = generateOTP();

      await sendMail({
        to: email,
        html: "<h1>welcome to sarahaApp</h1>",
        text: `your otp is ${otp}`,
      });

      await redis.setvalue({
        key: redis.getOtp(email),
        value: encrypt(otp.toString()),
        ttl: 3 * 60,
      });

      response(res, 201, { msg: "email sent" });
    })();
  } else {
    const { accessToken, refreshToken } = generateAccessAndRefreshTokens(user);
    return response(res, 201, { accessToken, refreshToken });
  }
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
      await redis.deleteKey(redis.getUserTokens({ id: user.id }));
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
      console.log(req.decoded.exp, Math.floor(Date.now() / 1000));
      await redis.setvalue({
        key: redis.getTokenName({ id: user.id, token: req.token }),
        value: req.token,
        ttl: req.decoded.exp - Math.floor(Date.now() / 1000),
      });
    } catch (err) {
      console.log(err);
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
    console.log(err);
    throw new Error("there is no files to delete", { cause: 403 });
  }
};

export const updateCoverPicture = async (req, res, next) => {
  try {
    const attachments = req.files;
    const attachmentsLength = attachments.length;
    const { user } = req;
    console.log(user.coverPhoto.length);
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
    console.log(err);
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
    console.log(err);
    throw new Error("deleting cover pictures failed", { caused: 401 });
  }
};

export const confirmMail = async (req, res, next) => {
  const { email, otp } = req.body;

  const CachedOtp = await redis.getvalue({
    key: redis.getOtp(email),
  });
  if (!CachedOtp) throw new Error("otp expired", { cause: 402 });

  if (!otp == decrypt(CachedOtp)) {
    throw new Error("incorrect otp", { cause: 403 });
  }

  const data = await redis.getvalue({ key: redis.getUserData({ email }) });
  data.confirmed = true;
  const user = await DB.create({
    model: userModel,
    data,
  });

  await redis.deleteKey(redis.getOtp(email));
  await redis.deleteKey(redis.OTPAttempts({ email }));
  await redis.deleteKey(redis.getUserData({ email }));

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

  const ttl = await redis.keyTtl({
    key: redis.getOtp,
  });

  if (ttl > 0) {
    throw new Error(`you can resend otp key after ${ttl}`, { cause: 403 });
  }

  const blockedOTP = await redis.keyTtl({
    key: redis.OTPblock({ email }),
  });

  if (blockedOTP) {
    throw new Error("you can sent a new otp after 1 minute", { cause: 403 });
  }

  const attempts = await redis.getvalue({
    key: redis.getvalue({ key: redis.OTPAttempts({ email }) }),
  });
  if (attempts > 3) {
    await redis.setvalue({
      key: redis.OTPblock({ email }),
      value: 1,
      ttl: 60,
    });
    throw new Error(`you cannot resend otp before 60 seconds`);
  }

  const otp = generateOTP();
  await sendMail({
    to: email,
    html: "<h1>welcome to Saraha app",
    text: `your otp is ${otp}`,
  });

  await redis.setvalue({
    key: redis.getOtp,
    to: hash(otp),
    ttl: 60 * 3,
  });

  await redis.incrValue({
    key: redis.OTPAttempts({ email }),
  });

  response(res, 201, { msg: "email sent" });
};

export const forgetPassword = async (req, res, next) => {
  const { email, newPassword, otp } = req.body;
  const CachedOTP = await redis.getvalue({
    key: redis.getOtp(email),
  });

  if (
    !compare({
      plainText: otp,
      hashedText: CachedOTP,
    })
  ) {
    throw new Error("expired or incorrect code", { cause: 401 });
  }

  await redis.deleteKey(await redis.keys(redis.getOtp(email)));

  const user = DB.findAndUpdate({
    model: userModel,
    filter: { email },
    update: {
      password: hash(newPassword),
    },
  });

  response(res, 201, { msg: "password updated" });
};

export const enableTwoStepVerifction = async (req, res, next) => {
  const { email, otp } = req.body;
  const CachedOtp = await redis.getvalue({
    key: redis.getOtp(email),
  });

  if (!CachedOtp) {
    throw new Error("otp expired", { cause: 406 });
  }

  if (
    !compare({
      plainText: otp,
      hashedText: CachedOtp,
    })
  ) {
    throw new Error("invalid", { cause: 403 });
  }

  const user = await DB.findAndUpdate({
    model: userModel,
    filter: {
      email,
      confirm: { exists: true },
      provider: provider.system,
    },
    update: {
      twoStepVerfiction: true,
    },
  });

  response(res, 201, { msg: "two step verifction enabled" });
};

export const loginConfirmation = async (req, res, next) => {
  const { email, otp } = req.body;
  const CachedOtp = await redis.getvalue({
    key: redis.getOtp(email),
  });

  if (
    !compare({
      plainText: otp,
      hashedText: CachedOtp,
    })
  ) {
    throw new Error("invalid", { cause: 403 });
  }

  const user = DB.find({
    model: userModel,
    filter: {
      email,
      confirm: { $exists: true },
    },
  });

  const { accessToken, refreshToken } = generateAccessAndRefreshTokens(user);

  response(res, 201, { accessToken, refreshToken });
};
