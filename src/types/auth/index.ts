import { Request } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import authValidations from "@src/validations/auth";

export type Role = "admin" | "patient" | "doctor" | "healthHub";

export interface IUser {
  _id: Types.ObjectId;
  username?: string;
  credential: string;
  password: string;
  accountVerified: boolean;
  verificationCode?: number | null;
  verificationCodeExpire?: Date | null;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  createdAt: Date;
  role: Role;
  forcePasswordReset: boolean;
}

export interface IUserMethods {
  comparePassword(enteredPassword: string): Promise<boolean>;
  generateVerificationCode(): number;
  generateResetPasswordToken(): string;
}

export interface AuthUser {
  _id: unknown;
  role: Role;
}

export type AuthenticatedRequest = Request & { user?: AuthUser };

export type IRegisterInput = z.infer<typeof authValidations.registerSchema>;
export type IVerifyOtpInput = z.infer<typeof authValidations.verifyOtpSchema>;
export type ILoginInput = z.infer<typeof authValidations.loginSchema>;
export type IForgotPasswordInput = z.infer<typeof authValidations.forgotPasswordSchema>;
export type IResetPasswordInput = z.infer<typeof authValidations.resetPasswordSchema>;
export type IForceResetInput = z.infer<typeof authValidations.forceResetPasswordSchema>;
export type ICompleteForcedResetInput = z.infer<typeof authValidations.completeForcedResetSchema>;
export type ISetupAdminInput = z.infer<typeof authValidations.setupAdminSchema>;

export interface IUploadedFiles {
  profile?: string;
  signature?: string;
}
