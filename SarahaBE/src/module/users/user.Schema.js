import Joi from "Joi";
import { gender } from "../../common/enum/enum.js";
// joi

export const UserSignUpSchema = {
  body: Joi.object({
    userName: Joi.string().min(1).required().messages({
      "any-required": "userName is required feild",
      "string-min": "userName must be at least 1 char",
    }),
    email: Joi.string().email().required().messages({
      "any-required": "email is required feild",
      "string-email": "email feild must be a valid email",
    }),
    password: Joi.string().alphanum().required().messages({
      "any-required": "password is required feild",
      "string-alphanum": "password must not contain a special chars",
    }),
    cpassword: Joi.string().valid(Joi.ref("password")).required().messages({
      "any-required": "cpassword is required feild",
      "string-ref": "the password is not the name",
    }),
    phone: Joi.number().integer().greater(8).required().messages({
      "any-required": "phone is required feild",
      "number-greater": "phone must be at least 8 digits",
      "number-integer": "phone must contain only digits",
    }),
    age: Joi.number().positive().integer().greater(3).required().messages({
      "any-required": "age is required feild",
      "number-positive": "age must be a positive number",
      "number-integer": "age a fixed number",
      "number-greater": "you must be more than 3 years old",
    }),
    gender: Joi.string().valid(gender.male, gender.female).default(gender.male),
    role: Joi.string().default("user"),
  }).required(),
};

export const UserLogInSchema = {
  body: Joi.object({
    email: Joi.string().email().required().messages({
      "any-required": "email is required feild",
    }),
    password: Joi.string().required().messages({
      "any-required": "email is required feild",
    }),
  }).required(),
};
