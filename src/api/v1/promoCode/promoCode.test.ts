import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "@src/app";
import HealthHub from "@src/model/HealthHub";
import Patient from "@src/model/Patient";
import PromoCode from "@src/model/PromoCode";
import { account, Account, newId, useDatabase } from "@src/test/helpers";

useDatabase();

let admin: Account, patient: Account, hub: Account, codeId: string;

beforeEach(async () => {
  admin = await account("admin");
  patient = await account("patient");
  hub = await account("healthHub");
  await PromoCode.init();
  await Patient.create({ _id: patient.id });
  await HealthHub.create({ _id: hub.id, pharmacyName: "P" });
  codeId = String((await PromoCode.create({ creatorId: hub.id, code: "HUB", percentage: 10 }))._id);
});

const as = (user: Account) => user.auth;
const validate = (user: Account, code = "HUB") =>
  request(app).post("/api/promoCodeValidate").set(as(user)).send({ code, userId: user.id });
const update = (body: object, user: Account = admin, id = codeId) =>
  request(app).patch(`/api/promoCodes/${id}`).set(as(user)).send(body);
const mine = (user: Account = hub, id = hub.id) => request(app).get(`/api/promoCodes/${id}`).set(as(user));
const saved = async () => (await PromoCode.findById(codeId))!;

describe("promo codes", () => {
  it("are created once per code by an admin", async () => {
    const body = { creatorId: admin.id, code: "NEW", percentage: 20, expiryDate: "", usageLimit: "" };
    const res = await request(app).post("/api/promoCode").set(as(admin)).send(body);
    expect(res.body).toMatchObject({ message: "promoCode created successfully", newPromoCode: { code: "NEW" } });
    const again = await request(app).post("/api/promoCode").set(as(admin)).send(body);
    expect(again.status).toBe(400);
    expect(again.body.message).toBe("Already use this promoCode");
  });

  it("apply to a patient and are remembered", async () => {
    const res = await validate(patient);
    expect(res.body).toMatchObject({ valid: "patient", percent: 10, author: { role: "healthHub" } });
    expect(res.body.author).not.toHaveProperty("password");
    expect((await Patient.findById(patient.id))!.appliedPromoCode).toBe("HUB");
    expect((await validate(hub)).body).toMatchObject({ valid: "notValid", percent: 0 });
    expect((await validate(patient, "NO")).body).toEqual({ valid: false, message: "Invalid promo code" });
  });

  it("are read by their owner and listed for admins", async () => {
    expect((await mine()).body).toMatchObject({ code: "HUB" });
    const res = await request(app).get("/api/promoCodes").set(as(admin));
    expect(res.body).toMatchObject([{ code: "HUB", author: { role: "healthHub" }, healthHub: { pharmacyName: "P" } }]);
  });

  it("are renamed and deleted", async () => {
    expect((await update({ code: "HUB2" }, hub)).body).toEqual({ message: "updated successfully" });
    expect((await saved()).code).toBe("HUB2");
    expect((await request(app).delete(`/api/promoCodes/${codeId}`).set(as(admin))).body).toEqual({ message: "Deleted Successfully" });
    expect(await PromoCode.countDocuments()).toBe(0);
  });
});

describe("safeguards", () => {
  it("keeps a hub to its own code's text", async () => {
    const other = await account("healthHub", "other");
    expect((await mine(other)).status).toBe(403);
    expect((await update({ code: "X" }, other)).status).toBe(403);
    await update({ percentage: 100, creatorId: hub.id }, hub).expect(200);
    expect((await saved()).percentage).toBe(10);
  });

  it("does not move the owner when an admin edits", async () => {
    await update({ percentage: 30, creatorId: admin.id }).expect(200);
    expect(await saved()).toMatchObject({ percentage: 30 });
    expect(String((await saved()).creatorId)).toBe(hub.id);
  });

  it("answers once for missing or taken codes, and an empty list", async () => {
    await PromoCode.create({ code: "TAKEN", percentage: 1 });
    expect((await update({ code: "TAKEN" })).status).toBe(400);
    expect((await update({ code: "Y" }, admin, newId())).status).toBe(404);
    expect((await mine(patient, patient.id)).status).toBe(400);
    await PromoCode.deleteMany({});
    expect((await request(app).get("/api/promoCodes").set(as(admin))).body).toEqual([]);
  });
});
