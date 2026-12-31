import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "@src/app";
import Appointment from "@src/model/Appointment";
import ApplyForAppointment from "@src/model/ApplyForAppointment";
import Doctor from "@src/model/Doctor";
import HealthHub from "@src/model/HealthHub";
import Patient from "@src/model/Patient";
import { account, Account, useDatabase } from "@src/test/helpers";

useDatabase();

let admin: Account, patient: Account, doctor: Account, hub: Account;
let appointmentId: string, requestId: string;

beforeEach(async () => {
  admin = await account("admin");
  patient = await account("patient");
  doctor = await account("doctor");
  hub = await account("healthHub");
  await Patient.create({ _id: patient.id });
  await HealthHub.create({ _id: hub.id });
  appointmentId = String(
    (await Appointment.create({ patient: patient.id, doctor: doctor.id, referenceHealhtHubID: hub.id }))._id,
  );
  requestId = String((await ApplyForAppointment.create({ doctorID: doctor.id, appointmentID: appointmentId }))._id);
  await Doctor.create({ _id: doctor.id, firstName: "Dee", applyForAppointments: [requestId] });
});

const confirm = (user: Account = doctor) =>
  request(app)
    .patch(`/api/appointments/${appointmentId}`)
    .set(user.auth)
    .send({ date: "2030-01-01", time: "9", googleMeetLink: "meet", reqApplyedID: requestId, status: "confirmed" });
const complete = (user: Account = doctor) => request(app).patch(`/api/appointments/status/${appointmentId}`).set(user.auth);
const reject = (user: Account = doctor) => request(app).delete(`/api/applyForAppointments/${requestId}`).set(user.auth);
const read = (user: Account) => request(app).get(`/api/appointments/${appointmentId}`).set(user.auth);
const list = (user: Account) => request(app).get("/api/appointments").set(user.auth);
const saved = async () => (await Appointment.findById(appointmentId))!;

describe("appointments", () => {
  it("lists and reads them with the people filled in", async () => {
    for (const user of [admin, patient, doctor, hub]) {
      const res = await list(user);
      expect(res.body).toMatchObject([{ _id: appointmentId, doctor: { firstName: "Dee" } }]);
    }
    expect((await read(patient)).body).toMatchObject({ _id: appointmentId, patient: { _id: patient.id } });
  });

  it("confirms a request", async () => {
    const res = await confirm();
    expect(res.body).toMatchObject({ message: "Updated Successfully", updatedAppointment: { status: "confirmed" } });
    expect(await ApplyForAppointment.countDocuments()).toBe(0);
    const profile = (await Doctor.findById(doctor.id))!;
    expect(profile.applyForAppointments).toHaveLength(0);
    expect(profile.appointments.map(String)).toEqual([appointmentId]);
  });

  it("rejects a request", async () => {
    expect((await reject()).body).toEqual({ message: "Deleted Successfully" });
    expect((await saved()).status).toBe("cancelled");
    expect((await Doctor.findById(doctor.id))!.appointments.map(String)).toEqual([appointmentId]);
  });

  it("completes one, and lets an admin mark the referral paid and delete", async () => {
    expect((await complete()).body).toEqual({ success: true, message: "updated status" });
    expect((await saved()).status).toBe("completed");
    await request(app).patch(`/api/appointments/referredPayment/${appointmentId}`).set(admin.auth).send({ referredPayment: true }).expect(200);
    expect((await saved()).referredPayment).toBe(true);
    await request(app).delete(`/api/appointments/${appointmentId}`).set(admin.auth).expect(200);
    expect(await Appointment.countDocuments()).toBe(0);
  });
});

describe("people who are not part of an appointment", () => {
  it("see nothing and change nothing", async () => {
    const stranger = await account("patient", "stranger");
    const otherDoctor = await account("doctor", "otherDoctor");
    const otherHub = await account("healthHub", "otherHub");
    for (const user of [stranger, otherDoctor, otherHub]) {
      expect((await list(user)).body).toEqual([]);
      expect((await read(user)).status).toBe(403);
    }
    expect((await confirm(otherDoctor)).status).toBe(403);
    expect((await complete(otherDoctor)).status).toBe(403);
    expect((await reject(otherDoctor)).status).toBe(403);
    expect((await saved()).status).toBe("panding");
    expect(await ApplyForAppointment.countDocuments()).toBe(1);
  });

  it("cannot use the removed booking routes", async () => {
    for (const url of ["/api/appointment", "/api/applyForAppointments"]) {
      expect((await request(app).post(url).set(patient.auth).send({})).status).toBe(404);
    }
  });
});
