import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "@src/app";
import Appointment from "@src/model/Appointment";
import Doctor from "@src/model/Doctor";
import MedicalRecord from "@src/model/MedicalRecord";
import Patient from "@src/model/Patient";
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

const account = async (role: string, name: string = role) => {
  const user = await User.create({ credential: `${name}@test.local`, password: "a", role: role as Role, accountVerified: true });
  const id = String(user._id);
  return { id, token: jwt.sign({ id }, "test-secret") };
};

type Account = Awaited<ReturnType<typeof account>>;
let admin: Account, patient: Account, doctor: Account, otherPatient: Account, otherDoctor: Account, hub: Account;
let appointmentId: string;

const appointmentFor = async (patientId: string, doctorId: string) =>
  String((await Appointment.create({ patient: patientId, doctor: doctorId, time: "10:00" }))._id);

beforeEach(async () => {
  await mongoose.connection.db!.dropDatabase();
  admin = await account("admin");
  patient = await account("patient");
  otherPatient = await account("patient", "other");
  doctor = await account("doctor");
  otherDoctor = await account("doctor", "otherDoctor");
  hub = await account("healthHub");
  for (const { id } of [patient, otherPatient]) await Patient.create({ _id: id });
  for (const { id } of [doctor, otherDoctor]) await Doctor.create({ _id: id });

  appointmentId = await appointmentFor(patient.id, doctor.id);
});

const as = (user: Account) => ({ Authorization: `Bearer ${user.token}` });
const read = (user: Account) => request(app).get("/api/medicalRecord").set(as(user));
const add = (user: Account, body: object) => request(app).post("/api/medicalRecord").set(as(user)).send(body);

describe("records created by other routes", () => {
  it("adds one when a patient removes an appointment", async () => {
    await Patient.findByIdAndUpdate(patient.id, { $push: { appointments: appointmentId } });
    await request(app)
      .patch(`/api/patientAppointment/${patient.id}`)
      .set(as(patient))
      .send({ appointmentID: appointmentId })
      .expect(200);
    expect(String((await MedicalRecord.findOne())!.medicalRecord)).toBe(appointmentId);
  });

  it("adds one when an admin deletes an appointment", async () => {
    await request(app).delete(`/api/appointments/${appointmentId}`).set(as(admin)).expect(200);
    await expect.poll(() => MedicalRecord.countDocuments()).toBe(1);
  });
});

describe("/api/medicalRecord", () => {
  it("lets an admin add a record and read it with the appointment filled in", async () => {
    const created = await add(admin, { appointmentID: appointmentId });
    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({ medicalRecord: appointmentId });

    const res = await read(admin);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].medicalRecord).toMatchObject({
      _id: appointmentId,
      patient: { _id: patient.id },
      doctor: { _id: doctor.id },
      testRecommendation: [],
    });
  });
});

describe("access", () => {
  let otherId: string;

  beforeEach(async () => {
    otherId = await appointmentFor(otherPatient.id, otherDoctor.id);
    await MedicalRecord.create([{ medicalRecord: appointmentId }, { medicalRecord: otherId }]);
  });

  const appointmentsSeenBy = async (user: Account) =>
    (await read(user).expect(200)).body.map((record: any) => record.medicalRecord._id);

  it("shows patients and doctors only their own records, and admins all", async () => {
    expect(await appointmentsSeenBy(patient)).toEqual([appointmentId]);
    expect(await appointmentsSeenBy(doctor)).toEqual([appointmentId]);
    expect(await appointmentsSeenBy(otherPatient)).toEqual([otherId]);
    expect(await appointmentsSeenBy(otherDoctor)).toEqual([otherId]);
    expect(await appointmentsSeenBy(admin)).toHaveLength(2);
  });

  it("refuses visitors and health hubs", async () => {
    expect((await request(app).get("/api/medicalRecord")).status).toBe(400);
    expect((await request(app).post("/api/medicalRecord").send({ appointmentID: appointmentId })).status).toBe(400);
    expect((await read(hub)).status).toBe(403);
  });

  it("lets only an admin add a record, for an appointment that exists", async () => {
    for (const user of [patient, doctor, hub]) {
      expect((await add(user, { appointmentID: appointmentId })).status).toBe(403);
    }
    expect((await add(admin, {})).status).toBe(400);
    expect((await add(admin, { appointmentID: "bad" })).status).toBe(400);
    expect((await add(admin, { appointmentID: String(new mongoose.Types.ObjectId()) })).status).toBe(404);
    expect(await MedicalRecord.countDocuments()).toBe(2);
  });
});
