import applyForAppointmentService from "@src/lib/applyForAppointment";
import doctorService from "@src/lib/doctor";
import Appointment from "@src/model/Appointment";
import "@src/model/MedicinInstruction";
import "@src/model/Prescription";
import "@src/model/TestRecommendation";
import { IAppointment, IConfirmInput, IReferredPaymentInput } from "@src/types/appointment";
import { AuthUser } from "@src/types/auth";
import error from "@src/utils/error";
import { Id } from "@src/types/common";

const details = [
  { path: "patient" },
  { path: "doctor" },
  { path: "testRecommendation" },
  { path: "prescription", populate: { path: "medicinInstructions" } },
];

const create = (payload: Record<string, unknown>) => Appointment.create(payload);

const exists = async (id: string) => Boolean(await Appointment.exists({ _id: id }));

const findIdsByParticipant = async (role: "patient" | "doctor", userId: string) =>
  (await Appointment.find({ [role]: userId }, "_id")).map((appointment) => appointment._id);

const removeById = (id: Id) => Appointment.findByIdAndDelete(id);

const findByTransactionId = (transactionId: string) => Appointment.findOne({ transactionId });

/** Admins see all; everyone else the appointments they take part in. */
const findAllItems = (user: AuthUser) => {
  const own = { $or: [{ patient: String(user._id) }, { doctor: String(user._id) }, { referenceHealhtHubID: String(user._id) }] };
  return Appointment.find(user.role === "admin" ? {} : own)
    .sort("-createdAt")
    .populate(details);
};

/** The patient, the doctor or the health hub that referred it. */
const isParticipant = (appointment: IAppointment, user: AuthUser) =>
  [appointment.patient, appointment.doctor, appointment.referenceHealhtHubID].some(
    (id) => id && String(id) === String(user._id),
  );

const findForParticipant = async (id: Id, user: AuthUser) => {
  const appointment = await Appointment.findById(id);
  if (!appointment) throw error(404, "Not Found", "Appointment not found");
  if (!isParticipant(appointment, user)) throw error(403, "Forbidden", "Permission Denied");
  return appointment;
};

/** As above, but only the appointment's own doctor. */
const findForDoctor = async (id: Id, user: AuthUser) => {
  const appointment = await findForParticipant(id, user);
  if (String(appointment.doctor) !== String(user._id)) throw error(403, "Forbidden", "Permission Denied");
  return appointment;
};

const findItemById = async ({ id, user }: { id: string; user: AuthUser }) => {
  const appointment = await findForParticipant(id, user);
  return appointment.populate(details);
};

/** The doctor accepts a request: the appointment moves from the request list to their own. */
const confirm = async ({ id, user, reqApplyedID, ...changes }: IConfirmInput & { id: string; user: AuthUser }) => {
  await findForDoctor(id, user);
  const request = reqApplyedID ? await applyForAppointmentService.findById(reqApplyedID) : null;
  if (request && request.appointmentID !== id) throw error(403, "Forbidden", "Permission Denied");

  const appointment = await Appointment.findByIdAndUpdate(id, { $set: changes as object }, { returnDocument: "after" });
  await doctorService.addAppointment(appointment!.doctor!, appointment!._id);
  await applyForAppointmentService.removeById(reqApplyedID!);
  await doctorService.removeRequest(appointment!.doctor!, reqApplyedID!);
  return appointment;
};

const complete = async ({ id, user }: { id: string; user: AuthUser }) => {
  await findForDoctor(id, user);
  await Appointment.findByIdAndUpdate(id, { $set: { status: "completed" } });
};

const cancel = async (id: Id) => {
  await Appointment.findByIdAndUpdate(id, { $set: { status: "cancelled" } });
};

const setReferredPayment = async (id: string, { referredPayment }: IReferredPaymentInput) => {
  await Appointment.findByIdAndUpdate(id, { $set: { referredPayment } as object });
};

const findByPrescription = (prescription: Id) => Appointment.findOne({ prescription });

const setPrescription = async (id: Id, prescription: Id) => {
  await Appointment.findByIdAndUpdate(id, { $set: { prescription } });
};

const addTest = async (id: Id, testId: Id) => {
  await Appointment.findByIdAndUpdate(id, { $push: { testRecommendation: testId } });
};

const findByTest = (testRecommendation: Id) => Appointment.findOne({ testRecommendation });

const findReferred = (hubId: string, exclude: Id[]) =>
  Appointment.find({ referenceHealhtHubID: hubId, _id: { $nin: exclude } })
    .sort("-createdAt")
    .populate("patient")
    .populate("doctor");

const findAllReferred = () =>
  Appointment.find({ referenceHealhtHubID: { $exists: true, $ne: null } })
    .sort("-createdAt")
    .populate("referenceHealhtHubID");

const appointmentService = {
  findReferred,
  findAllReferred,
  findByTest,
  addTest,
  findByPrescription,
  setPrescription,
  findAllItems,
  findForParticipant,
  findForDoctor,
  findItemById,
  confirm,
  complete,
  cancel,
  setReferredPayment,
  exists,
  findIdsByParticipant,
  create,
  removeById,
  findByTransactionId,
};

export default appointmentService;
