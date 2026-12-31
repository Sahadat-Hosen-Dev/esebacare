import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import Appointment from "@src/model/Appointment";
import ApplyForAppointment from "@src/model/ApplyForAppointment";
import Doctor from "@src/model/Doctor";
import HealthHub from "@src/model/HealthHub";
import Patient from "@src/model/Patient";
import User from "@src/model/User";

const gateway = vi.hoisted(() => ({ init: vi.fn(), validate: vi.fn() }));
vi.mock("sslcommerz-lts", () => ({
  default: class {
    init = gateway.init;
    validate = gateway.validate;
  },
}));

let mongo: MongoMemoryServer;
let patient: { id: string; token: string };
let hub: { id: string; token: string };
let ids: { doctorID: string; scheduleID: string; slotID: string };

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const account = async (role: "patient" | "healthHub") => {
  const user = await User.create({ credential: `${role}@test.local`, password: "a", role, accountVerified: true });
  const id = String(user._id);
  return { id, token: jwt.sign({ id }, "test-secret") };
};

beforeEach(async () => {
  await mongoose.connection.db!.dropDatabase();
  vi.clearAllMocks();
  gateway.init.mockResolvedValue({ GatewayPageURL: "https://pay.test/page" });

  patient = await account("patient");
  await Patient.create({ _id: patient.id });
  hub = await account("healthHub");
  await HealthHub.create({ _id: hub.id, pharmacyName: "Hub" });

  const doctor = await Doctor.create({
    _id: String(new mongoose.Types.ObjectId()),
    fee: 500,
    schedule: [{ date: "2027-01-05", slots: [{ time: "10:00", status: "available" }] }],
  });
  ids = {
    doctorID: String(doctor._id),
    scheduleID: String(doctor.schedule[0]._id),
    slotID: String(doctor.schedule[0].slots[0]._id),
  };
});

/** What PaymentPage.jsx sends */
const booking = (extra: Record<string, unknown> = {}) => ({
  ...ids,
  patientID: patient.id,
  referenceHealhtHubID: null,
  timeValue: "10:00",
  dateValue: "2027-01-05",
  age: 30,
  dateOfBirth: "1997-01-01",
  fullName: "Pat",
  gender: "female",
  height: 5,
  weight: 60,
  fee: 500,
  totalFee: 500,
  ...extra,
});

const send = (url: string, body: object, token = patient.token) =>
  request(app).post(url).set("Authorization", `Bearer ${token}`).send(body);

const slotStatus = async () => (await Doctor.findById(ids.doctorID))!.schedule[0].slots[0].status;

/** Start a payment, then post to the callback the way the gateway does */
const startPayment = async (extra: Record<string, unknown> = {}, token?: string) => {
  await send("/api/initApplyForPayment", booking(extra), token).expect(200);
  return gateway.init.mock.calls.at(-1)![0];
};

const callback = (url: string, body: Record<string, string>) => {
  const { pathname, search } = new URL(url);
  return request(app).post(pathname + search).type("form").send(body);
};

const pay = (data: any, extra: Record<string, unknown> = {}) => {
  gateway.validate.mockResolvedValue({
    status: "VALID",
    tran_id: data.tran_id,
    amount: String(data.total_amount),
    currency: "BDT",
    ...extra,
  });
  return callback(data.success_url, { tran_id: data.tran_id, val_id: "VAL123", status: "VALID" });
};

describe("POST /api/initApplyForPayment", () => {
  it("books an unpaid appointment and answers with the gateway page", async () => {
    const res = await send("/api/initApplyForPayment", booking());
    expect(res.status).toBe(200);
    expect(res.body).toBe("https://pay.test/page");

    const appointment = (await Appointment.findOne())!;
    expect(appointment).toMatchObject({ totalFee: 500, status: "panding", time: "10:00" });
    expect(String(appointment.patient)).toBe(patient.id);
    expect(appointment.patientDetails!.fullName).toBe("Pat");
    const application = (await ApplyForAppointment.findOne())!;
    expect(application).toMatchObject({ status: "Unpayed", doctorID: ids.doctorID });

    await vi.waitFor(async () => {
      expect((await Doctor.findById(ids.doctorID))!.applyForAppointments).toHaveLength(1);
      expect((await Patient.findById(patient.id))!.appointments).toHaveLength(1);
    });
    expect(gateway.init.mock.calls[0][0]).toMatchObject({ total_amount: 500, currency: "BDT", tran_id: appointment.transactionId });
  });

  it("adds a booking made by a health hub to the hub", async () => {
    await startPayment({ patientID: null, referenceHealhtHubID: hub.id }, hub.token);
    await vi.waitFor(async () => expect((await HealthHub.findById(hub.id))!.appointments).toHaveLength(1));
    expect(String((await Appointment.findOne())!.referenceHealhtHubID)).toBe(hub.id);
  });

  it("rejects missing fields", async () => {
    const res = await send("/api/initApplyForPayment", booking({ fullName: "" }));
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid Data! All Filled must be required.");
  });
});

describe("payment callbacks", () => {
  it("marks a successful payment paid and books the slot", async () => {
    const data = await startPayment();
    const res = await pay(data);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`http://front.test/success/${data.tran_id}`);
    expect((await ApplyForAppointment.findOne())!.status).toBe("Payed");
    expect(await slotStatus()).toBe("booked");
  });

  it.each(["fail", "cancel"])("removes the unpaid booking on %s", async (kind) => {
    const data = await startPayment();
    await vi.waitFor(async () => expect((await Patient.findById(patient.id))!.appointments).toHaveLength(1));
    const res = await callback(data[`${kind}_url`], { tran_id: data.tran_id, status: kind.toUpperCase() });
    expect(res.headers.location).toBe(`http://front.test/${kind}`);
    expect(await Appointment.countDocuments()).toBe(0);
    expect(await ApplyForAppointment.countDocuments()).toBe(0);
    expect((await Patient.findById(patient.id))!.appointments).toHaveLength(0);
    expect((await Doctor.findById(ids.doctorID))!.applyForAppointments).toHaveLength(0);
  });
});

describe("POST /api/freeAppointments", () => {
  it("rejects missing fields", async () => {
    const res = await send("/api/freeAppointments", booking({ slotID: "" }));
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid Data! All Filled must be required.");
  });
});
