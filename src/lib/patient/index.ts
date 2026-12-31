import imageService from "@src/lib/image";
import medicalRecordService from "@src/lib/medicalRecord";
import Patient from "@src/model/Patient";
import { AuthUser } from "@src/types/auth";
import { IProfileInput } from "@src/types/patient";
import assertOwner from "@src/utils/assertOwner";
import { Id } from "@src/types/common";

const createProfile = async (userId: string) => {
  await Patient.create({ _id: userId, image: "" });
};

const removeProfiles = async (ids: Id[]) => {
  await Patient.deleteMany({ _id: { $in: ids.map(String) } });
};

const addAppointment = async (id: Id, appointmentId: Id) => {
  await Patient.findByIdAndUpdate(id, { $push: { appointments: appointmentId } });
};

const removeAppointment = async (id: Id, appointmentId: Id) => {
  await Patient.findByIdAndUpdate(id, { $pull: { appointments: appointmentId } });
};

const setPromoCode = async (id: Id, appliedPromoCode: string) => {
  await Patient.findByIdAndUpdate(id, { $set: { appliedPromoCode } });
};

const findPromoCode = async (id: Id): Promise<string | undefined> =>
  (await Patient.findById(id))?.appliedPromoCode ?? undefined;

const findItemById = ({ id, user }: { id: string; user: AuthUser }) => {
  assertOwner(id, user);
  return Patient.findById(id).populate({
    path: "appointments",
    populate: [
      { path: "testRecommendation" },
      { path: "patient" },
      { path: "doctor" },
      { path: "prescription", populate: "medicinInstructions" },
    ],
  });
};

const updateProfile = ({ id, user, profile }: { id: string; user: AuthUser; profile: IProfileInput }) => {
  assertOwner(id, user);
  const changes = Object.fromEntries(Object.entries(profile).map(([key, value]) => [`profile.${key}`, value]));
  return Patient.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after" });
};

/** Take an appointment off the patient's list and keep a record of it. */
const detachAppointment = async ({ id, user, appointmentID }: { id: string; user: AuthUser; appointmentID: string }) => {
  assertOwner(id, user);
  // Matches only when the appointment is on this patient's list
  const patient = await Patient.findOneAndUpdate(
    { _id: id, appointments: appointmentID },
    { $pull: { appointments: appointmentID } },
  );
  if (patient) await medicalRecordService.archive(appointmentID);
};

const updateImage = async ({ id, user, filePath }: { id: string; user: AuthUser; filePath?: string }) => {
  if (String(user._id) !== id) {
    await imageService.discard(filePath);
    assertOwner(id, user);
  }

  const image = await imageService.upload(filePath);
  await Patient.findByIdAndUpdate(id, { $set: { image } });
};

const patientService = {
  findItemById,
  updateProfile,
  detachAppointment,
  updateImage,
  createProfile,
  removeProfiles,
  addAppointment,
  removeAppointment,
  setPromoCode,
  findPromoCode,
};

export default patientService;
