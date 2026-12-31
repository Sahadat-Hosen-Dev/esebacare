import { unlink } from "fs/promises";
import uploadOnCloudinary from "@src/infra/cloudinary";
import medicalRecordService from "@src/lib/medicalRecord";
import Patient from "@src/model/Patient";
import { AuthUser } from "@src/types/auth";
import { IProfileInput } from "@src/types/patient";
import error from "@src/utils/error";

const createProfile = async (userId: string) => {
  await Patient.create({ _id: userId, image: "" });
};

const removeProfiles = async (ids: unknown[]) => {
  await Patient.deleteMany({ _id: { $in: ids } });
};

const addAppointment = async (id: unknown, appointmentId: unknown) => {
  await Patient.findByIdAndUpdate(id, { $push: { appointments: appointmentId } });
};

const removeAppointment = async (id: unknown, appointmentId: unknown) => {
  await Patient.findByIdAndUpdate(id, { $pull: { appointments: appointmentId } });
};

const setPromoCode = async (id: unknown, appliedPromoCode: string) => {
  await Patient.findByIdAndUpdate(id, { $set: { appliedPromoCode } });
};

const findPromoCode = async (id: unknown): Promise<string | undefined> =>
  (await Patient.findById(id))?.appliedPromoCode ?? undefined;

/** A patient may only work with their own profile. */
const assertOwner = (id: string, user: AuthUser) => {
  if (String(user._id) !== id) throw error(403, "Forbidden", "Permission Denied");
};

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
  return Patient.findByIdAndUpdate(id, { $set: changes }, { new: true });
};

const removeItem = async ({ id, user }: { id: string; user: AuthUser }) => {
  assertOwner(id, user);
  await Patient.findByIdAndDelete(id);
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
  if (!filePath) throw error(400, "Bad Request", "Image is required", "image");
  if (String(user._id) !== id) {
    await unlink(filePath).catch(() => undefined);
    assertOwner(id, user);
  }

  const response = await uploadOnCloudinary(filePath);
  if (!response?.url) throw error(502, "Bad Gateway", "Image upload failed. Please try again");
  await Patient.findByIdAndUpdate(id, { $set: { image: response.url } });
};

const patientService = {
  findItemById,
  updateProfile,
  removeItem,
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
