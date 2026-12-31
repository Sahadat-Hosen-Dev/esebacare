import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "@src/app";
import Doctor from "@src/model/Doctor";
import HealthHub from "@src/model/HealthHub";
import Patient from "@src/model/Patient";
import PromoCode from "@src/model/PromoCode";
import User from "@src/model/User";
import { Role } from "@src/types/auth";

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const account = async (role: string, name: string = role, accountVerified = true) => {
  const user = await User.create({
    credential: `${name}@test.local`,
    password: "a",
    role: role as Role,
    accountVerified,
    verificationCode: 12345,
  });
  const id = String(user._id);
  return { id, token: jwt.sign({ id }, "test-secret") };
};

type Account = Awaited<ReturnType<typeof account>>;
let admin: Account, patient: Account, doctor: Account, applicant: Account, hub: Account;

beforeEach(async () => {
  await mongoose.connection.db!.dropDatabase();
  admin = await account("admin");
  patient = await account("patient");
  doctor = await account("doctor");
  applicant = await account("doctor", "applicant");
  hub = await account("healthHub");
  await account("patient", "unverified", false);
  await Patient.create({ _id: patient.id });
  await Doctor.create({ _id: doctor.id, isValid: true });
  await Doctor.create({ _id: applicant.id, isValid: false });
  await HealthHub.create({ _id: hub.id });
  await PromoCode.create({ creatorId: hub.id, code: "HUB", percentage: 10 });
});

const list = (user: Account) => request(app).get("/api/users").set("Authorization", `Bearer ${user.token}`);
const remove = (id: string, user: Account = admin) =>
  request(app).delete(`/api/users/${id}`).set("Authorization", `Bearer ${user.token}`);

describe("GET /api/users", () => {
  it("lists verified accounts and approved doctors, without secrets", async () => {
    const res = await list(admin);
    expect(res.status).toBe(200);
    expect(res.body.map((u: any) => u._id)).toEqual([admin.id, patient.id, doctor.id, hub.id]);
    for (const user of res.body) {
      expect(user).not.toHaveProperty("password");
      expect(user).not.toHaveProperty("verificationCode");
    }
  });

  it("is for admins only", async () => {
    expect((await list(patient)).status).toBe(403);
  });
});

describe("DELETE /api/users/:id", () => {
  it.each([
    ["patient", () => patient, Patient],
    ["doctor", () => doctor, Doctor],
    ["health hub", () => hub, HealthHub],
  ] as const)("removes a %s and their profile", async (_name, target, Profile: any) => {
    const res = await remove(target().id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "User Deleted Successfully" });
    expect(await User.findById(target().id)).toBeNull();
    expect(await Profile.findById(target().id)).toBeNull();
    expect(await PromoCode.countDocuments()).toBe(target() === hub ? 0 : 1);
  });

  it("answers 200 for an unknown id", async () => {
    expect((await remove(String(new mongoose.Types.ObjectId()))).status).toBe(200);
  });

  it("is for admins only", async () => {
    expect((await remove(patient.id, doctor)).status).toBe(403);
    expect(await User.findById(patient.id)).not.toBeNull();
  });
});

describe("delete safeguards", () => {
  it("refuses to delete the admin's own account", async () => {
    const res = await remove(admin.id);
    expect(res.status).toBe(400);
    expect(await User.findById(admin.id)).not.toBeNull();
  });

  it("removes every promo code of the deleted user", async () => {
    await PromoCode.create({ creatorId: hub.id, code: "SECOND", percentage: 5 });
    await remove(hub.id).expect(200);
    expect(await PromoCode.countDocuments()).toBe(0);
  });

  it("answers 400 to a malformed id", async () => {
    expect((await remove("bad")).status).toBe(400);
  });
});
