import Doctor from "@src/model/Doctor";
import { IUploadedFiles } from "@src/types/auth";
import { ISlot } from "@src/types/payment";

const profileKeys = [
  "firstName", "lastName", "dateOfBirth", "mobile", "nidOrPassport", "nationality", "gender", "fee",
  "organization", "biography", "title", "bmdcNumber", "bmdcExpiryDate", "degrees", "speciality",
  "yearOfExperience", "designation",
];

const createProfile = async (userId: string, data: Record<string, unknown>, images: IUploadedFiles) => {
  await Doctor.create({
    ...Object.fromEntries(profileKeys.map((key) => [key, data[key]])),
    _id: userId,
    profile: images.profile ?? "",
    signature: images.signature ?? "",
    schedule: JSON.parse((data.schedule as string) || "[]"),
  });
};

const findApprovedIds = async (ids: unknown[]): Promise<string[]> =>
  (await Doctor.find({ _id: { $in: ids }, isValid: true }, "_id")).map((doctor) => String(doctor._id));

const removeProfiles = async (ids: unknown[]) => {
  await Doctor.deleteMany({ _id: { $in: ids } });
};

const addRequest = async (doctorId: unknown, requestId: unknown) => {
  await Doctor.findByIdAndUpdate(doctorId, { $push: { applyForAppointments: requestId } });
};

const removeRequest = async (doctorId: unknown, requestId: unknown) => {
  await Doctor.findByIdAndUpdate(doctorId, { $pull: { applyForAppointments: requestId } });
};

const bookSlot = async ({ doctorID, scheduleID, slotID }: ISlot) => {
  await Doctor.updateOne(
    { _id: doctorID, "schedule._id": scheduleID, "schedule.slots._id": slotID },
    { $set: { "schedule.$[schedule].slots.$[slot].status": "booked" } },
    { arrayFilters: [{ "slot._id": slotID }, { "schedule._id": scheduleID }] },
  );
};

/** The doctor's fee, if the slot exists and is still free. */
const findAvailableSlotFee = async ({ doctorID, scheduleID, slotID }: ISlot): Promise<number | null> => {
  const doctor = await Doctor.findById(doctorID);
  const slot = doctor?.schedule.id(scheduleID)?.slots.id(slotID);
  return slot?.status === "available" ? (doctor!.fee ?? null) : null;
};

const doctorService = {
  findApprovedIds,
  createProfile,
  removeProfiles,
  addRequest,
  removeRequest,
  bookSlot,
  findAvailableSlotFee,
};

export default doctorService;
