import { Router } from "express";
import * as user from "./users.services.js";
import { authenticate } from "../../common/middleWare/authentication.js";
import { authorization } from "../../common/middleWare/authorization.js";
import { validateMiddleWare } from "../../common/middleWare/validation.js";
import * as UV from "./user.validation.Schema.js";
import { uploadHost, uploadLocal } from "../../common/middleWare/multer.js";
import role from "../../common/enum/role.js";
import fileExt from "../../common/enum/fileExt.js";
import { checkEmail } from "../../common/middleWare/checkEmail.js";
import { messageRouter } from "../message/message.controller.js";
const userRouter = Router();

userRouter.use("/:userId/messages", messageRouter);

userRouter.post(
  "/signup",
  uploadLocal({ customPath: "users", customTypes: fileExt.image }).fields([
    {
      name: "attachment",
      maxCount: 1,
    },
    {
      name: "attachments",
      maxCount: 2,
    },
  ]),
  validateMiddleWare(UV.UserSignUpSchema),
  checkEmail,
  user.signUp,
);

userRouter.get(
  "/confirm-email",
  validateMiddleWare(UV.UserConfirmMail),
  user.confirmMail,
);

userRouter.post("/signup/gmail", user.signUpWithGoogle);

userRouter.get("/login", validateMiddleWare(UV.UserLogInSchema), user.logIn);

userRouter.get("/token", user.getAccessToken);

userRouter.get(
  "/getProfile",
  authenticate,
  authorization([role.user, role.admin]),
  user.getProfile,
);

userRouter.get(
  "/share-profile/:userId",
  validateMiddleWare(UV.UserShareProfileSchema),
  user.shareProfile,
);

userRouter.patch(
  "/update-user",
  validateMiddleWare(UV.UserGetProfile),
  authenticate,
  user.updateUser,
);

userRouter.delete("/logout", authenticate, user.logout);

userRouter.get(
  "/count-search/:userId",
  authenticate,
  authorization([role.admin]),
  user.countSearch,
);

userRouter.delete("/deleteProfilePhoto", authenticate, user.deleteProfilePhoto);

userRouter.patch(
  "/updateProfilePicture",
  authenticate,
  uploadLocal({ customPath: "users", customTypes: fileExt.image }).single(
    "attachment",
  ),
  user.updateProfilePicture,
);

userRouter.delete("/deleteCoverPhoto", authenticate, user.deleteCoverPhotos);

userRouter.patch(
  "/updateCoverPictures",
  authenticate,
  uploadLocal({ customPath: "users", customTypes: fileExt.image }).array(
    "attachments",
    2,
  ),
  user.updateCoverPicture,
);

userRouter.get("/resend-otp", user.resendOtp);

userRouter.patch(
  "/forget-password",
  validateMiddleWare(UV.UserForgetPassword),
  user.forgetPassword,
);

userRouter.patch(
  "/reset-password",
  validateMiddleWare(UV.UserReSetPassword),
  user.resetPassword,
);

// userRouter.get(
//   "/enable-two-step-verfiction",
//   validateMiddleWare(UV.UserForgetPassword),
//   user.enableTwoStepVerifction,
// );

userRouter.patch(
  "/update-password",
  validateMiddleWare(UV.UserUpdatePasswordSchema),
  authenticate,
  user.updatePassword,
);

userRouter.get("/one-time-link", user.genOneTimeAccessLink);

userRouter.get(
  "/validateMagicLinkAndPassword/:accessToken",
  validateMiddleWare(UV.userForgetPasswordWithMagicLinkSchema),
  user.validateMagicLinkAndPassword,
);

export default userRouter;
