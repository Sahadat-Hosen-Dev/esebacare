import crypto from "crypto";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import { sendEmail } from "@src/infra/mail";
import { sendSms } from "@src/infra/sms";
import Doctor from "@src/model/Doctor";
import HealthHub from "@src/model/HealthHub";
import Patient from "@src/model/Patient";
import PromoCode from "@src/model/PromoCode";
import User from "@src/model/User";

vi.mock("@src/infra/mail", () => ({ sendEmail: vi.fn() }));
vi.mock("@src/infra/sms", () => ({ sendSms: vi.fn() }));
vi.mock("@src/infra/cloudinary", () => ({
  default: vi.fn(async (file: string) => ({ url: `http://cdn.test/${file.split(/[\\/]/).pop()}` })),
}));

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init(); // the unique index on credential
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await mongoose.connection.db!.dropDatabase();
  await User.syncIndexes();
  vi.clearAllMocks();
});

const account = { username: "Pat", credential: "pat@test.local", password: "secret1" };

const createUser = async (extra: Record<string, unknown> = {}) => {
  const user = await User.create({ ...account, accountVerified: true, role: "patient", ...extra });
  return { user, token: jwt.sign({ id: String(user._id) }, "test-secret") };
};

const login = (credential: string, password: string) =>
  request(app).post("/api/login").send({ credential, password });

describe("POST /api/register", () => {
  it("creates a patient account, then sends the code and creates the profile", async () => {
    const res = await request(app).post("/api/register").send(account);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: "Registration received. Please check your email for verification CODE.",
    });
    const user = await User.findOne({ credential: account.credential });
    expect(user).toMatchObject({ role: "patient", accountVerified: false });
    await vi.waitFor(async () => expect(await Patient.findById(String(user!._id))).not.toBeNull());
    expect(sendEmail).toHaveBeenCalledOnce();
    expect(sendSms).not.toHaveBeenCalled();
  });

  it("sends the code by SMS to a phone number", async () => {
    await request(app).post("/api/register").send({ ...account, credential: "01700000000" });
    await vi.waitFor(() =>
      expect(sendSms).toHaveBeenCalledWith(expect.objectContaining({ to: "+8801700000000" })),
    );
  });

  it("creates a doctor profile with uploaded files and schedule", async () => {
    await request(app)
      .post("/api/register")
      .field("username", "Doc")
      .field("credential", "doc@test.local")
      .field("password", "secret1")
      .field("role", "doctor")
      .field("firstName", "Dee")
      .field("fee", "500")
      .field("schedule", JSON.stringify([{ date: "2027-01-01", slots: [{ time: "10:00" }] }]))
      .attach("profile", Buffer.from("x"), "me.png")
      .expect(200);
    await vi.waitFor(async () => expect(await Doctor.countDocuments()).toBe(1));
    const doctor = await Doctor.findOne();
    expect(doctor).toMatchObject({ firstName: "Dee", fee: 500, isValid: false, signature: "" });
    expect(doctor!.profile).toContain("me.png");
    expect(doctor!.schedule).toHaveLength(1);
    expect(uploadOnCloudinary).toHaveBeenCalledOnce();
  });

  it("creates a health hub with its promo code", async () => {
    await request(app)
      .post("/api/register")
      .send({ ...account, role: "healthHub", phanmacyReg: "REG1", nid: "N1", service: "bKash", number: "017" })
      .expect(200);
    await vi.waitFor(async () => expect(await PromoCode.countDocuments({ code: "REG1", percentage: 10 })).toBe(1));
    expect(await HealthHub.findOne()).toMatchObject({ phanmacyReg: "REG1", status: "pending" });
  });

  it.each([
    [{ phanmacyReg: "REG1", nid: "N2" }, "pharmacyReg", "Pharmacy Registration already exists"],
    [{ phanmacyReg: "REG2", nid: "N1" }, "nid", "NID already exists"],
  ])("rejects a health hub that repeats %o", async (data, field, message) => {
    await HealthHub.create({ _id: "a", phanmacyReg: "REG1", nid: "N1" });
    const res = await request(app).post("/api/register").send({ ...account, role: "healthHub", ...data });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ field, message });
  });

  it("rejects missing fields", async () => {
    const res = await request(app).post("/api/register").send({ credential: "a@test.local" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("All fields are required");
  });

  it("rejects a credential that is already verified", async () => {
    await createUser();
    const res = await request(app).post("/api/register").send(account);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ field: "credential", message: "Email already in use!" });
  });
});

describe("POST /api/otp-verification", () => {
  const pending = (expiresIn = 60_000) =>
    User.create({ ...account, verificationCode: 12345, verificationCodeExpire: Date.now() + expiresIn });

  it("verifies the account and logs the user in", async () => {
    await pending();
    const res = await request(app).post("/api/otp-verification").send({ credential: account.credential, otp: "12345" });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: "Account Successfully Verified",
      user: { credential: account.credential, accountVerified: true },
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.token).toBeTruthy();
    expect((await login(account.credential, account.password)).status).toBe(200);
  });

  it.each([
    ["a wrong code", 60_000, 1, "Invalid OTP."],
    ["an expired code", -1, 12345, "OTP Expired."],
  ])("rejects %s", async (_name, expiresIn, otp, message) => {
    await pending(expiresIn);
    const res = await request(app).post("/api/otp-verification").send({ credential: account.credential, otp });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  it("rejects an unknown or malformed credential", async () => {
    const unknown = await request(app).post("/api/otp-verification").send({ credential: "x@test.local", otp: 1 });
    expect(unknown.body.message).toBe("User not found");
    const bad = await request(app).post("/api/otp-verification").send({ credential: "bad" });
    expect(bad.status).toBe(400);
    expect(bad.body.message).toBe("Invalid Credential");
  });
});

describe("POST /api/login", () => {
  it("returns the user and a token", async () => {
    await createUser();
    const res = await login(account.credential, account.password);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("User Logged in successfully");
    expect(Object.keys(res.body.user).sort()).toEqual(
      ["_id", "accountVerified", "credential", "forcePasswordReset", "role", "username"],
    );
    expect(jwt.verify(res.body.token, "test-secret")).toMatchObject({ id: res.body.user._id });
  });

  it.each([
    [account.credential, "nope", "Invalid email or password"],
    ["x@test.local", "secret1", "Invalid email or password"],
    [account.credential, "", "Email And Password are required"],
  ])("rejects %s / %s", async (credential, password, message) => {
    await createUser();
    const res = await login(credential, password);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });
});

describe("password reset", () => {
  it("emails a link whose token sets a new password", async () => {
    await createUser();
    const res = await request(app).post("/api/forgotPassword").send({ credential: account.credential });
    expect(res.body).toEqual({ success: true, message: `Your Reset URL send to ${account.credential}` });
    const { message } = vi.mocked(sendEmail).mock.calls[0][0];
    const token = message.match(/password\/reset\/(\w+)/)![1];

    const mismatch = await request(app).put(`/api/password/reset/${token}`).send({ password: "newpass1", confirmPassword: "other" });
    expect(mismatch.body.message).toBe("Password & Confirm Password do not match.");

    const done = await request(app).put(`/api/password/reset/${token}`).send({ password: "newpass1", confirmPassword: "newpass1" });
    expect(done.status).toBe(200);
    expect(done.body.message).toBe("Reset Password Successfully.");
    expect((await login(account.credential, "newpass1")).status).toBe(200);
  });

  it("answers 404 for an unknown account", async () => {
    const res = await request(app).post("/api/forgotPassword").send({ credential: "x@test.local" });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  it("rejects an expired link", async () => {
    const hash = crypto.createHash("sha256").update("abc").digest("hex");
    await createUser({ resetPasswordToken: hash, resetPasswordExpire: Date.now() - 1 });
    const res = await request(app).put("/api/password/reset/abc").send({ password: "a1", confirmPassword: "a1" });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain("invalid or has been expired");
  });
});

describe("forced reset and admin setup", () => {
  it("lets an admin set a temporary password that the patient then replaces", async () => {
    const admin = await createUser({ credential: "admin@test.local", role: "admin" });
    const patient = await createUser();
    const set = await request(app)
      .patch(`/api/users/${patient.user._id}/forceResetPassword`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ tempPassword: "temp123" });
    expect(set.body.success).toBe(true);
    expect((await login(account.credential, "temp123")).body.user.forcePasswordReset).toBe(true);

    const done = await request(app)
      .patch("/api/users/completeForcedReset")
      .set("Authorization", `Bearer ${patient.token}`)
      .send({ credential: account.credential, newPassword: "newpass1" });
    expect(done.body).toMatchObject({ success: true, message: "Password updated successfully.", user: { role: "patient" } });
    expect((await login(account.credential, "newpass1")).body.user.forcePasswordReset).toBe(false);
  });

  it("answers 404 for a temporary password on an unknown user, and 403 to a patient", async () => {
    const admin = await createUser({ credential: "admin@test.local", role: "admin" });
    const patient = await createUser();
    const url = `/api/users/${new mongoose.Types.ObjectId()}/forceResetPassword`;
    const missing = await request(app).patch(url).set("Authorization", `Bearer ${admin.token}`).send({ tempPassword: "t" });
    expect(missing.status).toBe(404);
    const denied = await request(app).patch(url).set("Authorization", `Bearer ${patient.token}`).send({ tempPassword: "t" });
    expect(denied.status).toBe(403);
  });

  it("lets only an admin create an admin", async () => {
    const admin = await createUser({ credential: "admin@test.local", role: "admin" });
    const body = { username: "B", credential: "b@test.local", password: "secret1" };
    const send = () => request(app).post("/api/setupAdmin").set("Authorization", `Bearer ${admin.token}`).send(body);
    const created = await send();
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ message: "Admin created" });
    expect((await send()).body).toEqual({ message: "Already used this email." });
    expect((await request(app).post("/api/setupAdmin").send(body)).status).toBe(400);
  });
});
