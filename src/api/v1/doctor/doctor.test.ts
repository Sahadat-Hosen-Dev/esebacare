import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import Appointment from "@src/model/Appointment";
import Doctor from "@src/model/Doctor";
import User from "@src/model/User";

vi.mock("@src/infra/cloudinary", () => ({ default: vi.fn() }));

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
  const user = await User.create({ credential: `${name}@test.local`, password: "a", role, accountVerified });
  const id = String(user._id);
  return { id, token: jwt.sign({ id }, "test-secret") };
};

type Account = Awaited<ReturnType<typeof account>>;
let admin: Account, doctor: Account, other: Account, patient: Account;
let appointmentId: string, scheduleID: string, slotID: string;

beforeEach(async () => {
  await mongoose.connection.db!.dropDatabase();
  vi.clearAllMocks();
  vi.mocked(uploadOnCloudinary).mockResolvedValue({ url: "http://cdn.test/me.png" } as never);

  admin = await account("admin");
  doctor = await account("doctor");
  other = await account("doctor", "other");
  patient = await account("patient");
  const unverified = await account("doctor", "unverified", false);

  appointmentId = String((await Appointment.create({ patient: patient.id, doctor: doctor.id }))._id);
  const created = await Doctor.create({
    _id: doctor.id,
    firstName: "Dee",
    isValid: true,
    fee: 500,
    mobile: 1700000000,
    nidOrPassport: "NID-1",
    dateOfBirth: "1980-01-01",
    signature: "sig.png",
    appointments: [appointmentId],
    schedule: [{ date: new Date("2020-01-05"), status: "available", slots: [{ time: "9:00 AM" }] }],
  });
  scheduleID = String(created.schedule[0]!._id);
  slotID = String(created.schedule[0]!.slots[0]!._id);
  await Doctor.create({ _id: other.id, firstName: "Oth" });
  await Doctor.create({ _id: unverified.id, firstName: "Un" });
});

const as = (user: Account) => ({ Authorization: `Bearer ${user.token}` });
const saved = async () => (await Doctor.findById(doctor.id))!;
const slots = async () => (await saved()).schedule[0]!.slots;
const month = () => [{ date: new Date().toISOString(), status: "available", slots: [{ time: "1:00 PM" }] }];

const update = (body: object, user: Account = doctor) =>
  request(app).patch(`/api/doctors/${doctor.id}`).set(as(user)).send(body);
const setSchedule = (schedule: object[], user: Account = doctor) =>
  request(app).patch(`/api/doctorSchedule/${doctor.id}`).set(as(user)).send({ schedule });
const scheduleStatus = (user: Account = doctor) =>
  request(app).patch("/api/doctorScheduleStatus").set(as(user)).send({ doctorID: doctor.id, scheduleID, status: "busy" });
const slotStatus = (user: Account = doctor) =>
  request(app)
    .patch("/api/doctorScheduleSlotStatus")
    .set(as(user))
    .send({ doctorID: doctor.id, scheduleID, slotID, time: "10:00 AM", status: "unavailable" });
const addSlot = (user: Account = doctor) =>
  request(app).patch(`/api/doctors/${doctor.id}/schedule/${scheduleID}`).set(as(user)).send({});
const deleteSlot = (slot = slotID, user: Account = doctor) =>
  request(app).delete(`/api/doctors/${doctor.id}/schedule/${scheduleID}/slot/${slot}`).set(as(user));
const removeAppointment = (user: Account = doctor) =>
  request(app).patch(`/api/doctorAppointment/${doctor.id}`).set(as(user)).send({ appointmentID: appointmentId });
const uploadImage = (user: Account = doctor) =>
  request(app).patch(`/api/doctorImage/${doctor.id}`).set(as(user)).attach("image", Buffer.from("x"), "me.png");
const removeProfile = (user: Account = doctor) => request(app).delete(`/api/doctors/${doctor.id}`).set(as(user));

describe("public reads", () => {
  it("lists approved doctors", async () => {
    const res = await request(app).get("/api/doctors");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ _id: doctor.id, firstName: "Dee", fee: 500, isValid: true });
    expect(res.body[0].schedule[0].slots).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ appointments: [], applyForAppointments: [] });
    for (const field of ["nidOrPassport", "mobile", "dateOfBirth", "document", "signature", "address"]) {
      expect(res.body[0]).not.toHaveProperty(field);
    }
  });

  it("reads one doctor with appointments filled in", async () => {
    const res = await request(app).get(`/api/doctors/${doctor.id}`);
    expect(res.body).toMatchObject({
      nidOrPassport: "NID-1",
      appointments: [{ _id: appointmentId, doctor: { firstName: "Dee" } }],
    });
  });
});

describe("GET /api/doctors/requested", () => {
  it("lists unapproved doctors with verified accounts, for admins", async () => {
    const res = await request(app).get("/api/doctors/requested").set(as(admin));
    expect(res.body.map((d: any) => d._id)).toEqual([other.id]);
    expect((await request(app).get("/api/doctors/requested").set(as(doctor))).status).toBe(403);
  });
});

describe("the doctor's own routes", () => {
  it("changes the profile, and lets an admin approve", async () => {
    expect((await update({ fee: "700" })).body.fee).toBe(700);
    await Doctor.updateOne({ _id: doctor.id }, { isValid: false });
    expect((await update({ isValid: "true" }, admin)).body.isValid).toBe(true);
  });

  it("sets the month's schedule once", async () => {
    expect((await setSchedule(month())).status).toBe(200);
    const again = await setSchedule(month());
    expect(again.status).toBe(400);
    expect(again.body.message).toBe("Schedule already updated for this month");
  });

  it("changes schedule and slot status", async () => {
    expect((await scheduleStatus()).body.message).toBe("Slot status updated successfully");
    expect((await slotStatus()).body.message).toBe("Slot status updated successfully");
    expect((await saved()).schedule[0]!.status).toBe("busy");
    expect((await slots())[0]).toMatchObject({ time: "10:00 AM", status: "unavailable" });
  });

  it("adds and deletes a slot", async () => {
    expect((await addSlot()).body.message).toBe("slot added successfully");
    expect(await slots()).toHaveLength(2);
    expect((await deleteSlot()).body.message).toBe("Slot deleted successfully");
    expect(await slots()).toHaveLength(1);
  });

  it("takes an appointment off the list", async () => {
    expect((await removeAppointment()).body).toEqual({ message: "Updated Successfully" });
    expect((await saved()).appointments).toHaveLength(0);
  });

  it("saves the uploaded image and removes the profile", async () => {
    expect((await uploadImage()).body).toEqual({ message: "update successfully" });
    expect((await saved()).profile).toBe("http://cdn.test/me.png");
    expect((await removeProfile()).body).toEqual({ message: "Deleted Successfully" });
    expect(await Doctor.findById(doctor.id)).toBeNull();
  });
});

describe("another doctor", () => {
  it.each([
    ["change the profile", () => update({ fee: 1 }, other)],
    ["set the schedule", () => setSchedule(month(), other)],
    ["change the schedule status", () => scheduleStatus(other)],
    ["change a slot", () => slotStatus(other)],
    ["add a slot", () => addSlot(other)],
    ["delete a slot", () => deleteSlot(slotID, other)],
    ["remove an appointment", () => removeAppointment(other)],
    ["change the image", () => uploadImage(other)],
    ["delete the profile", () => removeProfile(other)],
  ])("cannot %s", async (_name, act) => {
    const before = (await saved()).toObject();
    expect((await act()).status).toBe(403);
    expect((await saved()).toObject()).toEqual(before);
    expect(uploadOnCloudinary).not.toHaveBeenCalled();
  });

  it("cannot be a patient removing an appointment either", async () => {
    expect((await removeAppointment(patient)).status).toBe(403);
  });
});

describe("safeguards", () => {
  it("lets only an admin approve, and ignores protected fields", async () => {
    await Doctor.updateOne({ _id: doctor.id }, { isValid: false });
    await update({ isValid: "true", appointments: [], _id: other.id }).expect(200);
    expect(await saved()).toMatchObject({ isValid: false });
    expect((await saved()).appointments).toHaveLength(1);
  });

  it("answers 404 for a slot that does not exist and 400 for a bad id", async () => {
    expect((await deleteSlot(String(new mongoose.Types.ObjectId()))).status).toBe(404);
    expect((await deleteSlot("bad")).status).toBe(400);
    expect((await request(app).get("/api/doctors/bad")).status).toBe(400);
  });
});
