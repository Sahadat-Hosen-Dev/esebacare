import { z } from "zod";
import { isEmailOrPhone } from "@src/utils";

const required = (message: string) => z.string(message).min(1, message);
const fields = required("All fields are required");
const loginFields = required("Email And Password are required");

// Profile fields are passed on as sent; the Mongoose schemas cast them
const anyValue = z.unknown().optional();
const profileFields = Object.fromEntries(
  [
    "firstName", "lastName", "dateOfBirth", "mobile", "nidOrPassport", "nationality", "gender", "fee",
    "organization", "biography", "title", "bmdcNumber", "bmdcExpiryDate", "degrees", "speciality",
    "yearOfExperience", "designation", "schedule",
    "nid", "pharmacyName", "phanmacyReg", "country", "division", "district", "upazila", "category",
    "description", "facilities", "service", "number", "phone",
  ].map((name) => [name, anyValue]),
);

const registerSchema = z.object({
  username: fields,
  credential: fields,
  password: fields,
  // Admins are never created here
  role: z.enum(["patient", "doctor", "healthHub"], "Invalid role").default("patient"),
  ...profileFields,
});

const verifyOtpSchema = z.object({
  credential: z
    .string("Invalid Credential")
    .refine((value) => isEmailOrPhone(value) !== "invalid", "Invalid Credential"),
  otp: z.union([z.string(), z.number()]).optional(),
});

const loginSchema = z.object({ credential: loginFields, password: loginFields });

const forgotPasswordSchema = z.object({ credential: required("Invalid Credential") });

// Optional here: the service reports a bad link before a missing password
const resetPasswordSchema = z.object({
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
});

const forceResetPasswordSchema = z.object({ tempPassword: fields });

// The user comes from the token, so a `credential` sent by the client is ignored
const completeForcedResetSchema = z.object({ newPassword: fields });

const setupAdminSchema = z.object({ username: fields, credential: fields, password: fields });

const authValidations = {
  registerSchema,
  verifyOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  forceResetPasswordSchema,
  completeForcedResetSchema,
  setupAdminSchema,
};

export default authValidations;
