import { RequestHandler, Router } from "express";
import authControllers from "@src/api/v1/auth";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import upload from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import authValidations from "@src/validations/auth";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.post(
  "/api/register",
  upload.fields([{ name: "profile" }, { name: "signature" }]),
  validate(authValidations.registerSchema),
  authControllers.register,
);

router.post("/api/otp-verification", validate(authValidations.verifyOtpSchema), authControllers.verifyOtp);

router.post("/api/login", validate(authValidations.loginSchema), authControllers.login);

router.post("/api/forgotPassword", validate(authValidations.forgotPasswordSchema), authControllers.forgotPassword);

router.put(
  "/api/password/reset/:resetToken",
  validate(authValidations.resetPasswordSchema),
  authControllers.resetPassword as unknown as RequestHandler,
);

router.patch(
  "/api/users/completeForcedReset",
  authenticate,
  authorize(["patient"]),
  validate(authValidations.completeForcedResetSchema),
  authControllers.completeForcedReset,
);

router.patch(
  "/api/users/:id/forceResetPassword",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(authValidations.forceResetPasswordSchema),
  authControllers.forceResetPassword as unknown as RequestHandler,
);

router.post(
  "/api/setupAdmin",
  authenticate,
  authorize(["admin"]),
  validate(authValidations.setupAdminSchema),
  authControllers.setupAdmin,
);

export default router;
