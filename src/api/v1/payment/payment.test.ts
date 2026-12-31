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
import PromoCode from "@src/model/PromoCode";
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
    const appointment = (await Appointment.findOne())!;
    expect(String(appointment.referenceHealhtHubID)).toBe(hub.id);
    expect(appointment.patient).toBeUndefined();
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

/** A patient types a code on the payment page */
const applyCode = async (percentage: number, creatorId = new mongoose.Types.ObjectId()) => {
  await PromoCode.create({ code: `P${percentage}`, percentage, creatorId });
  return send("/api/promoCodeValidate", { code: `P${percentage}`, userId: patient.id }).expect(200);
};

describe("price", () => {
  it.each([1, 450, 0.5])("charges the doctor's fee when the browser claims %d without a code", async (totalFee) => {
    await startPayment({ totalFee });
    expect(gateway.init.mock.calls[0][0].total_amount).toBe(500);
    expect((await Appointment.findOne())!.totalFee).toBe(500);
  });

  it("gives the discount of an applied code and credits the health hub that owns it", async () => {
    const res = await applyCode(10, new mongoose.Types.ObjectId(hub.id));
    expect(res.body.author).toEqual({ _id: hub.id, role: "healthHub" });
    await startPayment({ totalFee: 450 });
    const appointment = (await Appointment.findOne())!;
    expect(appointment.totalFee).toBe(450);
    expect(String(appointment.referenceHealhtHubID)).toBe(hub.id);
  });

  it("ignores a patient id and health hub sent by the browser", async () => {
    await startPayment({ patientID: hub.id, referenceHealhtHubID: hub.id });
    const appointment = (await Appointment.findOne())!;
    expect(String(appointment.patient)).toBe(patient.id);
    expect(appointment.referenceHealhtHubID).toBeUndefined();
  });

  it("books for free only with an applied 100% code", async () => {
    const refused = await send("/api/freeAppointments", booking({ totalFee: 0 }));
    expect(refused.status).toBe(400);
    expect(await Appointment.countDocuments()).toBe(0);

    await applyCode(100);
    const res = await send("/api/freeAppointments", booking({ totalFee: 0 }));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: "successfully applied for free appointment",
      freeAppointmentId: String((await Appointment.findOne())!._id),
    });
    expect((await ApplyForAppointment.findOne())!.status).toBe("free");
    expect(await slotStatus()).toBe("booked");
  });

  it("refuses a slot that is already booked", async () => {
    await pay(await startPayment());
    const res = await send("/api/initApplyForPayment", booking());
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("This slot is not available");
    expect(await Appointment.countDocuments()).toBe(1);
  });

  it.each([
    ["rejects", () => gateway.init.mockRejectedValue(new Error("down"))],
    ["answers without a page", () => gateway.init.mockResolvedValue({ status: "FAILED" })],
  ])("removes the booking when the gateway %s", async (_name, fail) => {
    fail();
    const res = await send("/api/initApplyForPayment", booking());
    expect(res.status).toBe(502);
    expect(await Appointment.countDocuments()).toBe(0);
    expect(await ApplyForAppointment.countDocuments()).toBe(0);
  });
});

describe("forged callbacks", () => {
  it.each([
    ["an invalid payment", { status: "INVALID_TRANSACTION" }],
    ["a smaller amount", { amount: "10" }],
    ["another transaction", { tran_id: "other" }],
    ["another currency", { currency: "USD" }],
  ])("does not mark paid for %s", async (_name, answer) => {
    const res = await pay(await startPayment(), answer);
    expect(res.headers.location).toBe("http://front.test/fail");
    expect((await ApplyForAppointment.findOne())!.status).toBe("Unpayed");
    expect(await slotStatus()).toBe("available");
  });

  it("does not mark paid without a validation id", async () => {
    const data = await startPayment();
    for (const val_id of [undefined, "a&store_id=x"]) {
      const res = await callback(data.success_url, { tran_id: data.tran_id, ...(val_id && { val_id }) });
      expect(res.status).toBe(400);
    }
    expect(gateway.validate).not.toHaveBeenCalled();
  });

  it("never removes a health hub, a paid booking or anything named in the URL", async () => {
    const data = await startPayment();
    await pay(data);
    const appointment = (await Appointment.findOne())!;
    const url = `${data.fail_url}?appointmentID=${appointment._id}&referenceHealhtHubID=${hub.id}`;
    await callback(url, { tran_id: data.tran_id });
    await callback(url, { tran_id: "unknown" });
    expect(await HealthHub.countDocuments()).toBe(1);
    expect(await Appointment.countDocuments()).toBe(1);
    expect(await ApplyForAppointment.countDocuments()).toBe(1);
  });

  it("validates a repeated success only once", async () => {
    const data = await startPayment();
    await pay(data);
    const again = await pay(data);
    expect(again.headers.location).toBe(`http://front.test/success/${data.tran_id}`);
    expect(gateway.validate).toHaveBeenCalledOnce();
  });

  it("confirms a payment from the IPN alone", async () => {
    const data = await startPayment();
    gateway.validate.mockResolvedValue({ status: "VALIDATED", tran_id: data.tran_id, amount: "500", currency: "BDT" });
    await callback(data.ipn_url, { tran_id: data.tran_id, val_id: "V1", status: "VALID" }).expect(200);
    expect((await ApplyForAppointment.findOne())!.status).toBe("Payed");
    expect(await slotStatus()).toBe("booked");
  });
});
