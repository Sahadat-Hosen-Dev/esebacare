import uploadOnCloudinary from "@src/infra/cloudinary";
import medicalRecordService from "@src/lib/medicalRecord";
import Patient from "@src/model/Patient";
import { IProfileInput } from "@src/types/patient";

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

const findItemById = (id: string) =>
  Patient.findById(id).populate({
    path: "appointments",
    populate: [
      { path: "testRecommendation" },
      { path: "patient" },
      { path: "doctor" },
      { path: "prescription", populate: "medicinInstructions" },
    ],
  });

const updateProfile = (id: string, profile: IProfileInput) => {
  const changes = Object.fromEntries(Object.entries(profile).map(([key, value]) => [`profile.${key}`, value]));
  return Patient.findByIdAndUpdate(id, { $set: changes }, { new: true });
};

const removeItem = async (id: string) => {
  await Patient.findByIdAndDelete(id);
};

/** Take an appointment off the patient's list and keep a record of it. */
const detachAppointment = async (id: string, appointmentId?: string) => {
  const patient = await Patient.findByIdAndUpdate(id, { $pull: { appointments: appointmentId } });
  if (patient) await medicalRecordService.archive(appointmentId);
};

const updateImage = async (id: string, filePath?: string) => {
  const response = await uploadOnCloudinary(filePath);
  await Patient.findByIdAndUpdate(id, { $set: { image: response!.url } });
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
