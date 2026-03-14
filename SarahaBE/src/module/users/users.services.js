import * as DB from "../../DB/DB.services.js";
import { hash, compare } from "../../common/utils/securety/hash.securety.js";
import userModel from "../../DB/models/user.js";
import { create } from "../../DB/DB.services.js";
import response from "../../common/utils/response.js";
import * as jwtServices from "../../common/utils/securety/jwt.sevices.js";
import { OAuth2Client } from "google-auth-library";
import { provider } from "../../common/enum/enum.js";
import {
  uploadFile,
  deleteFiles,
  deleteOneFile,
} from "../../common/utils/cloudinary.js";
import * as SECRET from "../../../config/env.services.js";
import {
  decrypt,
  encrypt,
} from "../../common/utils/securety/crypto.securety.js";
import fs from "node:fs";
import * as en from "../../common/enum/enum.js";
import { v4 as uuidv4 } from "uuid";
import { invoketokensModel } from "../../DB/models/revokeTokens.js";

export const signUp = async (req, res, next) => {
  try {
    const { userName, email, age, gender, phone, provider, password, role } =
      req.body;

    let emailExsits = await DB.find({ model: userModel, filter: { email } });

    if (emailExsits) {
      throw new Error("this email is not unique*");
    }
    //attachment
    const { public_id, secure_url } = await uploadFile({
      folder: email,
      path: req.files.attachment[0].path,
    });

    //attachments
    const arrAttachmentsPaths = [];
    for (let idx of req.files.attachments) {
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

    const profilePhoto = {
      secure_url,
      public_id,
      local: req.files.attachment[0].path,
    };
    const coverPhoto = arrAttachmentsPathsOnCloud;
    const gallery = [];
    gallery.push({
      profilePhoto,
      coverPhoto,
    });

    let user = await create({
      model: userModel,
      data: {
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
    });

    response(res, 201, {
      name: user.userName,
      email: user.email,
      age: user.age,
      gender: user.gender,
    });
  } catch (err) {
    // delete form drive
    rollingBackUploadingToDrive(req.files);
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

  let [user] = await DB.find(userModel, { email });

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
  let user = await DB.find({ model: userModel, filter: { email } });
  if (!user) throw new Error("user does not exists", { cause: 405 });
  const match = compare(password, user.password);
  if (!match) throw new Error("incorrect password");

  const uuid = uuidv4();

  let accessToken = jwtServices.genToken({
    data: {
      userId: user._id.toString(),
      userRole: user.role,
      jti: uuid,
    },
    secret: SECRET.SECRET_USER_ACCESS_TOKEN,
    opts: {
      expiresIn: 60 * 5 * 1000,
    },
  });

  let refreshToken = jwtServices.genToken({
    data: {
      userId: user._id.toString(),
      userRole: user.role,
      jti: uuid,
    },
    secret: SECRET.SECRET_USER_REFRESH_TOKEN,
    opts: {
      expiresIn: "10h",
    },
  });

  response(res, 201, { accessToken, refreshToken });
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
      userRole == en.role.user
        ? SECRET.SECRET_USER_ACCESS_TOKEN
        : SECRET.SECRET_ADMIN_ACCESS_TOKEN,
    opts: {
      expiresIn: 60 * 5 * 1000,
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
  const updatedUser = await DB.findAndUpdate({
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

  const checkOldPassword = compare(oldPassword, user.password);

  if (!checkOldPassword) {
    throw new Error("old password doesn;t match", { cause: 403 });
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
      await req.user.save();
      // await del(await MediaKeySession(get_key({ userId: req.user.userId })));
    } catch (err) {
      throw new Error("error in logging out from all dvices", { cause: 403 });
    }
  } else {
    try {
      const invokeToken = await DB.create({
        model: invoketokensModel,
        data: {
          tokenId: req.decoded.jti,
          userId: req.user.id.toString(),
          expireAt: new Date(req.decoded.exp * 1000),
        },
      });
      // await setValue({
      //   key: revoked_key({ userId: req.user._id, jti: req.decoded.jti }),
      //   value: `${req.decoded.jti}`,
      //   ttl: req.decoded.exp - Math.floor(Date.now() / 1000),
      // });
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

function rollingBackUploadingToDrive(files) {
  for (let key of files) {
    fs.unlinkSync(key.path);
  }
}
