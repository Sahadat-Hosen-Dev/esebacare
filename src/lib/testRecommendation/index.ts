import appointmentService from "@src/lib/appointment";
import imageService from "@src/lib/image";
import TestRecommendation from "@src/model/TestRecommendation";
import { AuthUser } from "@src/types/auth";
import { ICreateTestInput } from "@src/types/testRecommendation";
import error from "@src/utils/error";

type Actor = { user: AuthUser };

const findAppointment = async (testId: string) => {
  const appointment = await appointmentService.findByTest(testId);
  if (!appointment) throw error(404, "Not Found", "Test not found");
  return appointment;
};

const create = async ({ user, testName, image, apppintmentID }: ICreateTestInput & Actor) => {
  await appointmentService.findForDoctor(apppintmentID, user);
  const test = await TestRecommendation.create({ testName, image } as object);
  await appointmentService.addTest(apppintmentID, test._id);
  return test;
};

/** The patient, or the health hub that referred them, uploads the result. */
const uploadResult = async ({ id, user, filePath }: { id: string; filePath?: string } & Actor) => {
  try {
    const appointment = await findAppointment(id);
    await appointmentService.findForParticipant(appointment._id, user);
  } catch (e) {
    await imageService.discard(filePath);
    throw e;
  }

  const image = await imageService.upload(filePath);
  return TestRecommendation.findByIdAndUpdate(id, { $set: { image } }, { returnDocument: "after" });
};

const removeItem = async ({ id, user }: { id: string } & Actor) => {
  const appointment = await findAppointment(id);
  await appointmentService.findForDoctor(appointment._id, user);
  await TestRecommendation.findByIdAndDelete(id);
};

const testRecommendationService = { create, uploadResult, removeItem };

export default testRecommendationService;
