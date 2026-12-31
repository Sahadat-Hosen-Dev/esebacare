import register from "./register";
import verifyOtp from "./verifyOtp";
import login from "./login";
import forgotPassword from "./forgotPassword";
import resetPassword from "./resetPassword";
import forceResetPassword from "./forceResetPassword";
import completeForcedReset from "./completeForcedReset";
import setupAdmin from "./setupAdmin";

const authControllers = {
  register,
  verifyOtp,
  login,
  forgotPassword,
  resetPassword,
  forceResetPassword,
  completeForcedReset,
  setupAdmin,
};

export default authControllers;
