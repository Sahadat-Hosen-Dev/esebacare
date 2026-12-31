import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import Appointment from "@src/model/Appointment";
import Doctor from "@src/model/Doctor";
import MedicalRecord from "@src/model/MedicalRecord";
import Patient from "@src/model/Patient";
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

const account = async (role: string, name: string = role) => {
  const user = await User.create({ credential: `${name}@test.local`, password: "a", role, accountVerified: true });
  const id = String(user._id);
  return { id, token: jwt.sign({ id }, "test-secret") };
};

type Account = Awaited<ReturnType<typeof account>>;
let patient: Account, other: Account, doctor: Account;
let appointmentId: string;

beforeEach(async () => {
  await mongoose.connection.db!.dropDatabase();
  vi.clearAllMocks();
  vi.mocked(uploadOnCloudinary).mockResolvedValue({ url: "http://cdn.test/me.png" } as never);

  patient = await account("patient");
  other = await account("patient", "other");
  doctor = await account("doctor");
  await Doctor.create({ _id: doctor.id, firstName: "Dee" });
  appointmentId = String((await Appointment.create({ patient: patient.id, doctor: doctor.id }))._id);
  await Patient.create({
    _id: patient.id,
    image: "",
    profile: { firstName: "Pat", age: 30 },
    appointments: [appointmentId],
  });
  await Patient.create({ _id: other.id, image: "" });
});

const as = (user: Account) => ({ Authorization: `Bearer ${user.token}` });
const read = (id: string, user: Account = patient) => request(app).get(`/api/patient/${id}`).set(as(user));
const update = (id: string, body: object, user: Account = patient) =>
  request(app).patch(`/api/patient/${id}`).set(as(user)).send(body);
const removeProfile = (id: string, user: Account = patient) =>
  request(app).delete(`/api/patients/${id}`).set(as(user));
const removeAppointment = (id: string, body: object, user: Account = patient) =>
  request(app).patch(`/api/patientAppointment/${id}`).set(as(user)).send(body);
const uploadImage = (id: string, user: Account = patient) =>
  request(app).patch(`/api/patientImage/${id}`).set(as(user)).attach("image", Buffer.from("x"), "me.png");

describe("the patient's own routes", () => {
  it("reads the profile with appointments filled in", async () => {
    const res = await read(patient.id);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      _id: patient.id,
      profile: { firstName: "Pat" },
      appointments: [{ _id: appointmentId, doctor: { firstName: "Dee" }, patient: { _id: patient.id } }],
    });
  });

  it("changes only the fields sent", async () => {
    const res = await update(patient.id, { lastName: "Lee", height: "5", appointments: [] });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Patient updated successfully");
    expect(res.body.updatedPatient.profile).toEqual({ firstName: "Pat", lastName: "Lee", age: 30, height: 5 });
    expect(res.body.updatedPatient.appointments).toHaveLength(1);
  });

  it("removes the profile", async () => {
    const res = await removeProfile(patient.id);
    expect(res.body).toEqual({ message: "Deleted Successfully" });
    expect(await Patient.findById(patient.id)).toBeNull();
    expect(await User.findById(patient.id)).not.toBeNull();
  });

  it("takes an appointment off the list and keeps a record of it", async () => {
    const res = await removeAppointment(patient.id, { appointmentID: appointmentId, doctorID: doctor.id });
    expect(res.body).toEqual({ message: "Updated Successfully" });
    expect((await Patient.findById(patient.id))!.appointments).toHaveLength(0);
    expect(await MedicalRecord.countDocuments()).toBe(1);
    expect(await Appointment.countDocuments()).toBe(1);
  });

  it("saves the uploaded image", async () => {
    const res = await uploadImage(patient.id);
    expect(res.body).toEqual({ message: "update successfully" });
    expect((await Patient.findById(patient.id))!.image).toBe("http://cdn.test/me.png");
  });

  it("is for patients only", async () => {
    expect((await read(patient.id, doctor)).status).toBe(403);
  });
});

describe("another patient", () => {
  it.each([
    ["read", () => read(patient.id, other)],
    ["change", () => update(patient.id, { firstName: "X" }, other)],
    ["delete", () => removeProfile(patient.id, other)],
    ["remove an appointment from", () => removeAppointment(patient.id, { appointmentID: appointmentId }, other)],
    ["change the image of", () => uploadImage(patient.id, other)],
  ])("cannot %s this profile", async (_name, act) => {
    const res = await act();
    expect(res.status).toBe(403);
    expect(await Patient.findById(patient.id)).toMatchObject({ image: "", profile: { firstName: "Pat" } });
    expect((await Patient.findById(patient.id))!.appointments).toHaveLength(1);
    expect(uploadOnCloudinary).not.toHaveBeenCalled();
  });
});

describe("bad input", () => {
  it("keeps no record for an appointment that is not on the list", async () => {
    await removeAppointment(other.id, { appointmentID: appointmentId }, other).expect(200);
    expect(await MedicalRecord.countDocuments()).toBe(0);
  });

  it("answers 400 to a malformed id or appointment id", async () => {
    expect((await read("bad")).status).toBe(400);
    expect((await removeAppointment(patient.id, { appointmentID: "bad" })).status).toBe(400);
  });

  it("answers 400 without a file and 502 when the upload fails", async () => {
    const none = await request(app).patch(`/api/patientImage/${patient.id}`).set(as(patient));
    expect(none.status).toBe(400);
    vi.mocked(uploadOnCloudinary).mockResolvedValue(null as never);
    expect((await uploadImage(patient.id)).status).toBe(502);
    expect((await Patient.findById(patient.id))!.image).toBe("");
  });
});
