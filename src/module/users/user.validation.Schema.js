import Joi from "joi";
import { generalRuls } from "../../common/utils/validationRules.js";

export const UserSignUpSchema = Joi.object({
  body: Joi.object({
    userName: generalRuls.userName.required(),
    email: generalRuls.email.required(),
    password: generalRuls.password.required(),
    cpassword: generalRuls.cpassword.required(),
    phone: generalRuls.phone.required(),
    age: generalRuls.age.required(),
    gender: generalRuls.gender,
    role: generalRuls.role,
  }).required(),

  // fields
  files: Joi.object({
    attachment: Joi.array()
      .max(1)
      .items(generalRuls.files.required())
      .required(),
    attachments: Joi.array()
      .max(2)
      .items(generalRuls.files.required())
      .required(),
  }).required(),
});

export const UserLogInSchema = Joi.object({
  body: Joi.object({
    email: generalRuls.email.required(),
    password: generalRuls.password.required(),
  }).required(),
});

export const UserShareProfileSchema = Joi.object({
  params: {
    userId: generalRuls.userId.required(),
  },
});

export const UserUpdatePasswordSchema = Joi.object({
  body: {
    oldPassword: generalRuls.password.required(),
    newPassword: generalRuls.password.required(),
    cNewPassword: generalRuls.password.valid(Joi.ref("newPassword")).required(),
  },
}).required();

export const UserUpdatedata = Joi.object({
  body: {
    lastName: generalRuls.userName,
    firstName: generalRuls.userName,
    phone: generalRuls.phone,
    gender: generalRuls.gender,
    age: generalRuls.age,
  },
}).required();

export const UserConfirmMail = Joi.object({
  email: generalRuls.email,
  otp: generalRuls.otp,
}).required();

export const UserForgetPassword = Joi.object({
  email: generalRuls.email.required(),
  newPassword: generalRuls.password.required(),
  otp: generalRuls.otp.required(),
}).required();

export const UserLogInConfimation = Joi.object({
  email: generalRuls.email.required(),
  otp: generalRuls.otp.required(),
}).required();

export const UserReSetPassword = Joi.object({
  email: generalRuls.email.required(),
  password: generalRuls.password.required(),
  otp: generalRuls.otp.required(),
}).required();

export const userForgetPasswordWithMagicLinkSchema = Joi.object({
  body: Joi.object({
    password: generalRuls.password.required(),
    cPassword: generalRuls.cpassword.required(),
  }),
}).required();
