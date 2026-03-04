import * as DB from "../../DB/DB.services.js";
import { encrypt } from "../../common/utils/securety/crypto.securety.js";
import { hash, compare } from "../../common/utils/securety/hash.securety.js";
import userModel from "../../DB/models/user.js";
import { create } from "../../DB/DB.services.js";
import response from "../../common/utils/response.js";
import { signToken } from "../../common/utils/securety/jwt.sevices.js";
import { OAuth2Client } from "google-auth-library";
import { provider } from "../../common/enum/enum.js";
import { sentOIP } from "../../common/utils/email/email.services.js";
import { uploadFile } from "../../common/utils/cloudinary.js";
import fs from "node:fs";

export const signUp = async (req, res, next) => {
  try {
    const {
      userName,
      email,
      age,
      gender,
      phone,
      provider,
      password,
      cpassword,
    } = req.body;
    if (password != cpassword)
      throw new Error("the password is not the same", { cause: 401 });
    if (!phone)
      throw new Error("please make sure to add your phone number", {
        cause: 401,
      });
    let emailExsits = await DB.find(userModel, { email });
    if (emailExsits.length > 0) {
      throw new Error("this email is not unique*");
    }

    let emailOtp = sentOIP({ email });
    let { otp } = req.body;
    // if ( otp != emailOtp ) throw new Error("verfiction error");

    // cloudinary
    const { asset_id, public_id } = await uploadFile(
      req.files.attachment[0].path,
    );
    // localUpload
    const profilePhoto = req.files.attachment[0].path;

    let user = await create(userModel, {
      userName,
      email,
      age,
      gender,
      provider,
      phone: encrypt(phone),
      password: hash(password),
      profilePhoto: {
        localUpload: profilePhoto,
        hostUpload: { asset_id, public_id },
      },
    });

    response(res, 201, {
      name: user.userName,
      email: user.email,
      age: user.age,
      gender: user.gender,
    });
  } catch (err) {
    for (let key of Object.values(req.files)) {
      for (let obj of key) {
        const { path } = obj;
        fs.unlinkSync(path);
      }
    }
    throw new Error(err.message, { cause: 501 });
  }
};

export const logIn = async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password)
    throw new Error("please make sure you filled the required fields");

  let [user] = await DB.find(userModel, { email });

  if (!user) throw new Error("cannot find the user");

  const match = compare(password, user.password);

  if (!match) throw new Error("please insert the correct passwords");

  let accessToken = signToken(user.id);

  response(res, 201, { token: accessToken });
};

export const signUpWithGoogle = async (req, res, next) => {
  const { idToken } = req.body;

  const client = new OAuth2Client();

  const verify = await client.verifyIdToken({
    idToken,
    audience:
      "868970033987-lfjjobhgrf0s770r0hipueatr212ruj4.apps.googleusercontent.com",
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

export const getProfile = async (req, res, next) => {
  const { fistName, lastName, email, gender } = req.user;
  response(res, 201, {
    fistName,
    lastName,
    email,
    gender,
  });
};
