import crypto from "crypto";
import defaults from "@src/config/defaults";
import uploadOnCloudinary from "@src/infra/cloudinary";
import logger from "@src/infra/logger";
import { sendEmail } from "@src/infra/mail";
import { sendSms } from "@src/infra/sms";
import doctorService from "@src/lib/doctor";
import healthHubService from "@src/lib/healthHub";
import patientService from "@src/lib/patient";
import promoCodeService from "@src/lib/promoCode";
import tokenService from "@src/lib/token";
import userService from "@src/lib/user";
import {
  AuthUser,
  ICompleteForcedResetInput,
  IForceResetInput,
  ILoginInput,
  IRegisterInput,
  IResetPasswordInput,
  ISetupAdminInput,
  IUploadedFiles,
  IVerifyOtpInput,
  Role,
} from "@src/types/auth";
import { Id, IPath } from "@src/types/common";
import { isEmailOrPhone } from "@src/utils";
import error from "@src/utils/error";
import { resetPasswordEmail, verificationEmail } from "./templates";

type UserDocument = NonNullable<Awaited<ReturnType<typeof userService.findById>>>;

const badRequest = (message: string, field?: string) => error(400, "Bad Request", message, field);

const toSession = (user: UserDocument, message: string) => ({
  success: true,
  user: {
    _id: user._id,
    username: user.username,
    credential: user.credential,
    role: user.role,
    accountVerified: user.accountVerified,
    forcePasswordReset: user.forcePasswordReset,
  },
  message,
  token: tokenService.generateToken({ id: String(user._id) }),
});

const removeAccounts = async (ids: Id[]) => {
  if (!ids.length) return;

  await Promise.all([
    doctorService.removeProfiles(ids),
    patientService.removeProfiles(ids),
    healthHubService.removeProfiles(ids),
    promoCodeService.removeByOwners(ids),
    userService.removeMany(ids),
  ]);
};

const register = async ({ username, credential, password, role, ...profile }: IRegisterInput) => {
  const data = profile as Record<string, unknown>;

  if (await userService.findVerifiedByCredential(credential)) {
    throw badRequest("Email already in use!", "credential");
  }
  // Registering again replaces the attempt that was never verified
  await removeAccounts((await userService.findPendingByCredential(credential)).map((u) => u._id));

  if (role === "healthHub") {
    if (await healthHubService.existsByPharmacyReg(data.phanmacyReg as string)) {
      throw badRequest("Pharmacy Registration already exists", "pharmacyReg");
    }
    if (await healthHubService.existsByNid(data.nid as string)) {
      throw badRequest("NID already exists", "nid");
    }
  }

  const user = await userService.create({ username, credential, password, role: role as Role });
  const code = user.generateVerificationCode();
  await user.save();

  return { userId: String(user._id), code };
};

const sendVerificationCode = async (credential: string, code: number) => {
  try {
    const method = isEmailOrPhone(credential);
    if (method === "email") {
      await sendEmail({
        credential,
        subject: "Your Verification Code From Sureline",
        message: verificationEmail(code),
      });
    }
    if (method === "phone") {
      await sendSms({ to: `+88${credential}`, body: `Your OTP is ${String(code).split("").join(" ")}` });
    }
  } catch (e) {
    logger.error("Sending the verification code failed", e);
  }
};

const upload = async (file?: string): Promise<string> =>
  file ? (await uploadOnCloudinary(file))?.url ?? "" : "";

/** The slow part of registration. Runs after the response has been sent. */
const completeRegistration = async (
  { userId, code }: { userId: string; code: number },
  { credential, role, password: _password, username: _username, ...profile }: IRegisterInput,
  files: IUploadedFiles,
) => {
  await sendVerificationCode(credential, code);

  if (role === "patient") return patientService.createProfile(userId);
  if (role !== "doctor" && role !== "healthHub") return;

  const [profileUrl, signatureUrl] = await Promise.all([upload(files.profile), upload(files.signature)]);
  const images = { profile: profileUrl, signature: signatureUrl };
  const data = profile as Record<string, unknown>;

  if (role === "doctor") return doctorService.createProfile(userId, data, images);

  await healthHubService.createProfile(userId, data, images);
  await promoCodeService.createForOwner(userId, data.phanmacyReg as string);
};

const verifyOtp = async ({ credential, otp }: IVerifyOtpInput) => {
  const [user] = await userService.findPendingByCredential(credential);
  if (!user) throw badRequest("User not found");

  if (user.verificationCode !== Number(otp)) throw badRequest("Invalid OTP.");
  if (Date.now() > new Date(user.verificationCodeExpire ?? 0).getTime()) {
    throw badRequest("OTP Expired.");
  }

  user.accountVerified = true;
  user.verificationCode = null;
  user.verificationCodeExpire = null;
  await user.save({ validateModifiedOnly: true });

  return toSession(user, "Account Successfully Verified");
};

const login = async ({ credential, password }: ILoginInput) => {
  const user = await userService.findVerifiedWithPassword(credential);
  if (!user || !(await user.comparePassword(password))) {
    throw badRequest("Invalid email or password");
  }
  return toSession(user, "User Logged in successfully");
};

const forgotPassword = async (credential: string) => {
  const user = await userService.findVerifiedByCredential(credential);
  if (!user) throw error(404, "Not Found", "User not found");
  if (isEmailOrPhone(credential) !== "email") {
    throw badRequest("Password reset is only available by email. Please contact support.");
  }

  const resetToken = user.generateResetPasswordToken();
  await user.save({ validateBeforeSave: false });
  const url = `${process.env.FRONT_END_BASE_URL}/password/reset/${resetToken}`;

  try {
    await sendEmail({ credential, subject: "Your Reset URL", message: resetPasswordEmail(url) });
  } catch (e) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    logger.error("Sending the reset link failed", e);
    throw error(500, "Internal Server Error", "Cannot send reset password token");
  }
};

const resetPassword = async ({
  resetToken,
  password,
  confirmPassword,
}: IResetPasswordInput & { resetToken: string }) => {
  const hash = crypto.createHash("sha256").update(resetToken).digest("hex");
  const user = await userService.findByResetToken(hash);
  if (!user) {
    throw badRequest("Reset password token is invalid or has been expired. Send Again Reset Link");
  }
  if (password !== confirmPassword) throw badRequest("Password & Confirm Password do not match.");
  if (!password) throw badRequest("All fields are required");

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return toSession(user, "Reset Password Successfully.");
};

const forceResetPassword = async ({ id, tempPassword }: IPath & IForceResetInput) => {
  const user = await userService.findById(id);
  if (!user) throw error(404, "Not Found", "User not found");

  user.password = tempPassword;
  user.forcePasswordReset = true;
  await user.save();
};

const completeForcedReset = async ({ user: { _id }, newPassword }: ICompleteForcedResetInput & { user: AuthUser }) => {
  const user = await userService.findById(String(_id));
  if (!user) throw error(404, "Not Found", "User not found");
  if (!user.forcePasswordReset) throw badRequest("No password reset is required for this account");

  user.password = newPassword;
  user.forcePasswordReset = false;
  await user.save();
  return toSession(user, "Password updated successfully.").user;
};

const setupAdmin = async (payload: ISetupAdminInput) => {
  if (await userService.findByCredential(payload.credential)) {
    throw badRequest("Already used this email.");
  }
  await userService.create({ ...payload, accountVerified: true, role: "admin" });
};

/** Create the first admin from the environment when there is none. */
const seedAdmin = async (admin: Partial<ISetupAdminInput>) => {
  if (await userService.findAdmin()) return;
  await userService.create({ ...admin, accountVerified: true, role: "admin" });
};

const removeUnverifiedAccounts = async () => {
  const cutoff = new Date(Date.now() - defaults.unverifiedAccountTtlMs);
  await removeAccounts((await userService.findUnverifiedBefore(cutoff)).map((u) => u._id));
};

const authService = {
  register,
  completeRegistration,
  verifyOtp,
  login,
  forgotPassword,
  resetPassword,
  forceResetPassword,
  completeForcedReset,
  setupAdmin,
  seedAdmin,
  removeUnverifiedAccounts,
};

export default authService;
