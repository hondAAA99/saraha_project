import Joi from "joi";
import gender from "../enum/gender.js";
import role from "../enum/role.js";
import { Types } from "mongoose";

export const generalRuls = {
  userName: Joi.string().min(1).messages({
    "any-required": "userName is required feild",
    "string-min": "userName must be at least 1 char",
  }),
  email: Joi.string().email().messages({
    "any-required": "email is required feild",
    "string-email": "email feild must be a valid email",
  }),
  password: Joi.string().alphanum().messages({
    "any-required": "password is required feild",
    "string-alphanum": "password must not contain a special chars",
  }),
  cpassword: Joi.string().valid(Joi.ref("password")).messages({
    "any-required": "cpassword is required feild",
    "string-ref": "the password is not the name",
  }),
  phone: Joi.string()
    .pattern(/^01[0125][0-9]{8}/)
    .messages({
      "any-required": "phone is required feild",
      "number-regex": "phone must be 11 digits",
      "number-number": "phone must contain only digits",
    }),
  age: Joi.string()
    .pattern(/^[1-9]{2}/)
    .messages({
      "any-required": "age is required feild",
      "number-positive": "age must be a positive number",
      "number-integer": "age a fixed number",
      "number-greater": "you must be more than 3 years old",
      "number-regex": "you are not qualified enough",
    }),
  gender: Joi.string().valid(gender.male, gender.female).default(gender.male),
  role: Joi.string().default(role.user),

  files: Joi.object({
    fieldname: Joi.string(),
    originalname: Joi.string(),
    encoding: Joi.string(),
    mimetype: Joi.string(),
    destination: Joi.string(),
    filename: Joi.string(),
    path: Joi.string(),
    size: Joi.number(),
  }),

  userId: Joi.string().custom((value, helper) => {
    const data = Types.ObjectId.isValid(value);
    return data ? value : helper.message("inValid userId");
  }),

  otp: Joi.string().length(6).message({
    "any-required": "otp is required feild",
    "any-length": "otp must be 6 digits only",
  }),

  content: Joi.string().max(200),
};
