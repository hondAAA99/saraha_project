import { Router } from "express";
import * as user from "./users.services.js";
import { authenticate } from "../../common/middleWare/authentication.js";
import { authorization } from "../../common/middleWare/authorization.js";
import { validateMiddleWare } from "../../common/middleWare/validation.js";
import * as UV from "./user.Schema.js";
import { upload } from "../../common/middleWare/multer.js";
import { fileExt } from "../../common/enum/enum.js";

const userRouter = Router();

userRouter.post(
  "/signup",
  upload({ customPath: "users", customTypes: [...fileExt.image] }).single(
    "attachment",
  ),
  // validateMiddleWare(UV.UserSignUpSchema),
  user.signUp,
);

userRouter.get("/login", validateMiddleWare(UV.UserLogInSchema), user.logIn);

userRouter.post("/signup/gmail", user.signUpWithGoogle);

userRouter.get(
  "/getProfile",
  authenticate,
  authorization(["user"]),
  user.getProfile,
);

userRouter.get("/{*demo}", (req, res, next) => {
  res.status(200).send("hello my user");
});

export default userRouter;
