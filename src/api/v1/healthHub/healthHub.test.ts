import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import Appointment from "@src/model/Appointment";
import HealthHub from "@src/model/HealthHub";
import { account, Account, useDatabase } from "@src/test/helpers";

vi.mock("@src/infra/cloudinary", () => ({ default: vi.fn() }));
useDatabase();

let admin: Account, hub: Account, own: string, referred: string;

beforeEach(async () => {
  vi.mocked(uploadOnCloudinary).mockImplementation((async (file?: string) => (file ? { url: "http://cdn.test/h.png" } : null)) as never);
  admin = await account("admin");
  hub = await account("healthHub");
  own = String((await Appointment.create({ referenceHealhtHubID: hub.id }))._id);
  referred = String((await Appointment.create({ referenceHealhtHubID: hub.id }))._id);
  await HealthHub.create({
    _id: hub.id,
    pharmacyName: "P",
    nid: "N1",
    phanmacyReg: "R1",
    division: "Dhaka",
    facilities: "a,b",
    phone: "1",
    payment: { service: "bKash", number: "017" },
    appointments: [own],
  });
});

const read = (user: Account = hub) => request(app).get(`/api/healthHub/${hub.id}`).set(user.auth);
const update = (body: Record<string, string>, user: Account = hub) =>
  request(app).patch(`/api/healthHub/${hub.id}`).set(user.auth).field(body);
const refs = (user: Account = hub) => request(app).get(`/api/healthHub/${hub.id}/refAppointments`).set(user.auth);
const saved = async () => (await HealthHub.findById(hub.id))!;

describe("health hubs", () => {
  it("are listed publicly", async () => {
    const res = await request(app).get("/api/healthHub");
    expect(res.body).toMatchObject([{ _id: hub.id, pharmacyName: "P", division: "Dhaka", facilities: "a,b", phone: "1" }]);
  });

  it("read their own profile and referred appointments", async () => {
    expect((await read()).body).toMatchObject({ nid: "N1", appointments: [{ _id: own }] });
    expect((await refs()).body.map((a: any) => a._id)).toEqual([referred]);
  });

  it("let an admin see every referral", async () => {
    const res = await request(app).get("/api/allRefAppointments").set(admin.auth);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].referenceHealhtHubID).toMatchObject({ pharmacyName: "P", payment: { number: "017" } });
  });

  it("change their own profile", async () => {
    const res = await update({ pharmacyName: "New", number: "018" });
    expect(res.body).toEqual({ message: "updated successfully" });
    expect(await saved()).toMatchObject({ pharmacyName: "New", nid: "N1", payment: { service: "bKash", number: "018" } });
  });
});

describe("safeguards", () => {
  it("shows no national id or payment account publicly", async () => {
    const [listed] = (await request(app).get("/api/healthHub")).body;
    expect(listed).not.toHaveProperty("nid");
    expect(listed).not.toHaveProperty("payment");
    expect(listed.appointments).toEqual([]);
  });

  it("keeps another hub out", async () => {
    const other = await account("healthHub", "other");
    expect((await read(other)).status).toBe(403);
    expect((await refs(other)).status).toBe(403);
    expect((await update({ pharmacyName: "X" }, other)).status).toBe(403);
    expect((await saved()).pharmacyName).toBe("P");
  });

  it("accepts the hub's own NID, refuses another's, and ignores status", async () => {
    await HealthHub.create({ _id: "other", nid: "N2" });
    await update({ nid: "N1", phanmacyReg: "R1", status: "approved" }).expect(200);
    expect((await saved()).status).toBe("pending");
    expect((await update({ nid: "N2" })).status).toBe(400);
  });
});
