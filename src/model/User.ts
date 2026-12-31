import bcrypt from "bcrypt";
import crypto from "crypto";
import { Model, Schema, model } from "mongoose";
import { IUser, IUserMethods } from "@src/types/auth";

type UserModel = Model<IUser, {}, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>({
  username: String,
  credential: { type: String, unique: true },
  password: String,
  accountVerified: { type: Boolean, default: false },
  verificationCode: Number,
  verificationCodeExpire: Date,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  createdAt: { type: Date, default: Date.now },
  role: { type: String, default: "patient" },
  forcePasswordReset: { type: Boolean, default: false },
});

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    next();
  }
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (enteredPassword: string) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateVerificationCode = function () {
  const firstDigit = Math.floor(Math.random() * 9) + 1;
  const rest = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  const code = Number(`${firstDigit}${rest}`);

  this.verificationCode = code;
  this.verificationCodeExpire = new Date(Date.now() + 10 * 60 * 1000);
  return code;
};

userSchema.methods.generateResetPasswordToken = function () {
  const resetToken = crypto.randomBytes(20).toString("hex");

  this.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  this.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
  return resetToken;
};

const User = model<IUser, UserModel>("User", userSchema);

export default User;
