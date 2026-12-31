import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "@src/app";
import Appointment from "@src/model/Appointment";
import MedicinInstruction from "@src/model/MedicinInstruction";
import Prescription from "@src/model/Prescription";
import { account, Account, useDatabase } from "@src/test/helpers";

useDatabase();

let patient: Account, doctor: Account;
let appointmentId: string, prescriptionId: string, medicineId: string;

beforeEach(async () => {
  patient = await account("patient");
  doctor = await account("doctor");
  medicineId = String((await MedicinInstruction.create({ medicinName: "A" }))._id);
  prescriptionId = String((await Prescription.create({ problem: "cough", medicinInstructions: [medicineId] }))._id);
  appointmentId = String(
    (await Appointment.create({ patient: patient.id, doctor: doctor.id, prescription: prescriptionId }))._id,
  );
});

const create = async (user: Account = doctor) => {
  const empty = await Appointment.create({ patient: patient.id, doctor: doctor.id });
  return request(app).post("/api/prescriptions").set(user.auth).send({ problem: "flu", appointmentID: String(empty._id) });
};
const read = (user: Account) => request(app).get(`/api/prescriptions/${prescriptionId}`).set(user.auth);
const update = (body: object, user: Account = doctor) =>
  request(app).patch(`/api/prescriptions/${prescriptionId}`).set(user.auth).send({ updatedData: body });
const remove = (user: Account = doctor) => request(app).delete(`/api/prescriptions/${prescriptionId}`).set(user.auth);
const addMedicine = (user: Account = doctor) =>
  request(app).post("/api/medicinInstructions").set(user.auth).send({ medicinName: "B", dosage: "1", prescriptionID: prescriptionId });
const updateMedicine = (user: Account = doctor) =>
  request(app).patch(`/api/medicinInstructions/${medicineId}`).set(user.auth).send({ medicinName: "C" });
const removeMedicine = (user: Account = doctor) =>
  request(app).delete(`/api/medicinInstructions/${medicineId}`).set(user.auth);
const saved = async () => (await Prescription.findById(prescriptionId))!;

describe("prescriptions", () => {
  it("adds one to an appointment", async () => {
    const res = await create();
    expect(res.body).toMatchObject({ problem: "flu" });
    expect(res.body.ref).toHaveLength(5);
    expect(await Appointment.exists({ prescription: res.body._id })).not.toBeNull();
  });

  it("refuses a second one", async () => {
    const res = await request(app).post("/api/prescriptions").set(doctor.auth).send({ appointmentID: appointmentId });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Already create an prescription");
  });

  it("is read by the patient and the doctor", async () => {
    for (const user of [patient, doctor]) {
      expect((await read(user)).body).toMatchObject({ problem: "cough", medicinInstructions: [{ medicinName: "A" }] });
    }
  });

  it("is changed and removed", async () => {
    expect((await update({ advice: "rest" })).body).toEqual({ message: "Updated Successfully" });
    expect((await saved()).advice).toBe("rest");
    expect((await remove()).body).toEqual({ message: "Deleted Successfully" });
    expect(await Prescription.findById(prescriptionId)).toBeNull();
  });
});

describe("medicine instructions", () => {
  it("are added, changed and removed", async () => {
    expect((await addMedicine()).body).toMatchObject({ medicinName: "B" });
    expect((await saved()).medicinInstructions).toHaveLength(2);
    expect((await updateMedicine()).body.updatedMedicin).toMatchObject({ medicinName: "C" });
    expect((await removeMedicine()).body).toEqual({ message: "Deleted Successfully" });
    expect(await MedicinInstruction.findById(medicineId)).toBeNull();
  });
});
