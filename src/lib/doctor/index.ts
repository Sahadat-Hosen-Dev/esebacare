import { format } from "date-fns";
import { Types } from "mongoose";
import imageService from "@src/lib/image";
import Doctor from "@src/model/Doctor";
import { AuthUser } from "@src/types/auth";
import { IDoctorProfileInput, IScheduleStatusInput, ISlotStatusInput } from "@src/types/doctor";
import assertOwner from "@src/utils/assertOwner";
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

/** The public list: no identity documents, contact details or patients' bookings. */
const findAllItems = async () => {
  const doctors = await Doctor.find({ isValid: true }).select("-nidOrPassport -mobile -dateOfBirth -document -signature -address").lean();
  return doctors.map((doctor) => ({ ...doctor, appointments: [], applyForAppointments: [] }));
};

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

/** Doctors edit their own profile; only an admin can approve it. */
const updateProfile = ({ id, user, profile }: { id: string; user: AuthUser; profile: IDoctorProfileInput }) => {
  const { isValid, ...changes } = profile;
  if (user.role !== "admin") assertOwner(id, user);
  const update = user.role === "admin" ? { ...changes, isValid } : changes;
  return Doctor.findByIdAndUpdate(id, { $set: update as object }, { new: true });
};

const setSchedule = async ({ id, user, schedule }: { id: string; user: AuthUser; schedule: unknown[] }) => {
  assertOwner(id, user);
  const doctor = await Doctor.findById(id);
  const scheduleDate = doctor?.schedule[0]?.date;

  if (scheduleDate && format(scheduleDate, "yyyy-M") === format(new Date(), "yyyy-M")) {
    throw error(400, "Bad Request", "Schedule already updated for this month");
  }

  return Doctor.findByIdAndUpdate(id, { $set: { schedule } }, { new: true });
};

const removeItem = async ({ id, user }: { id: string; user: AuthUser }) => {
  assertOwner(id, user);
  await Doctor.findByIdAndDelete(id);
};

const detachAppointment = async ({ id, user, appointmentID }: { id: string; user: AuthUser; appointmentID?: string }) => {
  assertOwner(id, user);
  await Doctor.findByIdAndUpdate(id, { $pull: { appointments: appointmentID } });
};

const updateImage = async ({ id, user, filePath }: { id: string; user: AuthUser; filePath?: string }) => {
  if (String(user._id) !== id) await imageService.discard(filePath);
  assertOwner(id, user);

  const profile = await imageService.upload(filePath);
  await Doctor.findByIdAndUpdate(id, { $set: { profile } });
};

const setSlotStatus = async ({ user, doctorID, scheduleID, slotID, time, status }: ISlotStatusInput & { user: AuthUser }) => {
  assertOwner(doctorID, user);
  const result = await Doctor.updateOne(
    { _id: doctorID, "schedule._id": scheduleID, "schedule.slots._id": slotID },
    { $set: { "schedule.$[schedule].slots.$[slot].status": status, "schedule.$[schedule].slots.$[slot].time": time } },
    { arrayFilters: [{ "slot._id": slotID }, { "schedule._id": scheduleID }] },
  );
  return result.modifiedCount > 0;
};

const setScheduleStatus = async ({ user, doctorID, scheduleID, status }: IScheduleStatusInput & { user: AuthUser }) => {
  assertOwner(doctorID, user);
  const result = await Doctor.updateOne(
    { _id: doctorID, "schedule._id": scheduleID },
    { $set: { "schedule.$[schedule].status": status } },
    { arrayFilters: [{ "schedule._id": scheduleID }] },
  );
  return result.modifiedCount > 0;
};

const addSlot = async ({ id, user, scheduleID }: { id: string; user: AuthUser; scheduleID: string }) => {
  assertOwner(id, user);
  await Doctor.updateOne(
    { _id: id, "schedule._id": scheduleID },
    { $push: { "schedule.$.slots": { _id: new Types.ObjectId(), time: "0:00 AM", status: "unavailable" } } },
  );
};

const removeSlot = async ({ id, user, scheduleID, slotID }: { id: string; user: AuthUser; scheduleID: string; slotID: string }) => {
  assertOwner(id, user);
  const doctor = await Doctor.findById(id);
  if (!doctor?.schedule.id(scheduleID)?.slots.id(slotID)) {
    throw error(404, "Not Found", "Slot or schedule not found");
  }
  await Doctor.updateOne({ _id: id, "schedule._id": scheduleID }, { $pull: { "schedule.$.slots": { _id: slotID } } });
};

const addAppointment = async (doctorId: unknown, appointmentId: unknown) => {
  await Doctor.findByIdAndUpdate(doctorId, { $push: { appointments: appointmentId } });
};

const doctorService = {
  addAppointment,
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
