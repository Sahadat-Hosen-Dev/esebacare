import { format } from "date-fns";
import { Types } from "mongoose";
import imageService from "@src/lib/image";
import Doctor from "@src/model/Doctor";
import { IDoctorProfileInput, IScheduleStatusInput, ISlotStatusInput } from "@src/types/doctor";
import error from "@src/utils/error";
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

const findAllItems = () =>
  Doctor.find({ isValid: true })
    .populate("applyForAppointments")
    .populate({
      path: "appointments",
      populate: [{ path: "testRecommendation" }, { path: "prescription", populate: "medicinInstructions" }],
    });

/** Unapproved doctors among the given (verified) accounts. */
const findRequested = (userIds: unknown[]) => Doctor.find({ isValid: false, _id: { $in: userIds } });

const findItemById = (id: string) =>
  Doctor.findById(id)
    .populate("applyForAppointments")
    .populate({
      path: "appointments",
      populate: [
        { path: "testRecommendation" },
        { path: "patient" },
        { path: "doctor" },
        { path: "prescription", populate: "medicinInstructions" },
      ],
    });

const updateProfile = (id: string, profile: IDoctorProfileInput) =>
  Doctor.findByIdAndUpdate(id, { $set: profile as object }, { new: true });

const setSchedule = async (id: string, schedule: unknown[]) => {
  const doctor = await Doctor.findById(id);
  const scheduleDate = doctor?.schedule[0]?.date;

  if (scheduleDate && format(scheduleDate, "M") === format(new Date(), "M")) {
    throw error(400, "Bad Request", "Schedule already updated for this month");
  }

  return Doctor.findByIdAndUpdate(id, { $set: { schedule } }, { new: true });
};

const removeItem = async (id: string) => {
  await Doctor.findByIdAndDelete(id);
};

const detachAppointment = async (id: string, appointmentId?: string) => {
  await Doctor.findByIdAndUpdate(id, { $pull: { appointments: appointmentId } });
};

const updateImage = async (id: string, filePath?: string) => {
  const profile = await imageService.upload(filePath);
  await Doctor.findByIdAndUpdate(id, { $set: { profile } });
};

const setSlotStatus = async ({ doctorID, scheduleID, slotID, time, status }: ISlotStatusInput) => {
  const result = await Doctor.updateOne(
    { _id: doctorID, "schedule._id": scheduleID, "schedule.slots._id": slotID },
    { $set: { "schedule.$[schedule].slots.$[slot].status": status, "schedule.$[schedule].slots.$[slot].time": time } },
    { arrayFilters: [{ "slot._id": slotID }, { "schedule._id": scheduleID }] },
  );
  return result.modifiedCount > 0;
};

const setScheduleStatus = async ({ doctorID, scheduleID, status }: IScheduleStatusInput) => {
  const result = await Doctor.updateOne(
    { _id: doctorID, "schedule._id": scheduleID },
    { $set: { "schedule.$[schedule].status": status } },
    { arrayFilters: [{ "schedule._id": scheduleID }] },
  );
  return result.modifiedCount > 0;
};

const addSlot = async (id: string, scheduleID: string) => {
  await Doctor.updateOne(
    { _id: id, "schedule._id": scheduleID },
    { $push: { "schedule.$.slots": { _id: new Types.ObjectId(), time: "0:00 AM", status: "unavailable" } } },
  );
};

const removeSlot = async (id: string, scheduleID: string, slotID: string) => {
  await Doctor.updateOne(
    { _id: id, "schedule._id": scheduleID },
    { $pull: { "schedule.$.slots": { _id: slotID } } },
  );
};

const doctorService = {
  findAllItems,
  findRequested,
  findItemById,
  updateProfile,
  setSchedule,
  removeItem,
  detachAppointment,
  updateImage,
  setSlotStatus,
  setScheduleStatus,
  addSlot,
  removeSlot,
  findApprovedIds,
  createProfile,
  removeProfiles,
  addRequest,
  removeRequest,
  bookSlot,
  findAvailableSlotFee,
};

export default doctorService;
