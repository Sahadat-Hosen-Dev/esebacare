import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import Appointment from "@src/model/Appointment";
import TestRecommendation from "@src/model/TestRecommendation";
import { account, Account, useDatabase } from "@src/test/helpers";

vi.mock("@src/infra/cloudinary", () => ({ default: vi.fn() }));
useDatabase();

let patient: Account, doctor: Account, hub: Account;
let appointmentId: string, testId: string;

beforeEach(async () => {
  vi.mocked(uploadOnCloudinary).mockResolvedValue({ url: "http://cdn.test/r.png" } as never);
  patient = await account("patient");
  doctor = await account("doctor");
  hub = await account("healthHub");
  testId = String((await TestRecommendation.create({ testName: "CBC" }))._id);
  appointmentId = String(
    (await Appointment.create({ patient: patient.id, doctor: doctor.id, referenceHealhtHubID: hub.id, testRecommendation: [testId] }))._id,
  );
});

const create = (user: Account = doctor) =>
  request(app).post("/api/testRecommendations").set(user.auth).send({ testName: "ECG", apppintmentID: appointmentId });
const upload = (user: Account) =>
  request(app).patch(`/api/testRecommendations/${testId}`).set(user.auth).attach("image", Buffer.from("x"), "r.png");
const remove = (user: Account = doctor) => request(app).delete(`/api/testRecommendations/${testId}`).set(user.auth);

describe("test recommendations", () => {
  it("adds one to the appointment", async () => {
    const res = await create();
    expect(res.body).toMatchObject({ testName: "ECG" });
    expect((await Appointment.findById(appointmentId))!.testRecommendation).toHaveLength(2);
  });

  it("takes a result from the patient or the referring hub", async () => {
    for (const user of [patient, hub]) {
      const res = await upload(user);
      expect(res.body).toMatchObject({ message: "Updated Successfully", updatedTest: { image: "http://cdn.test/r.png" } });
    }
  });

  it("is deleted", async () => {
    expect((await remove()).body).toEqual({ message: "Deleted Successfully" });
    expect(await TestRecommendation.countDocuments()).toBe(0);
  });
});
