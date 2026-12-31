import medicalRecordService from "@src/lib/medicalRecord";
import applyForAppointmentService from "@src/lib/applyForAppointment";
import doctorService from "@src/lib/doctor";
import Appointment from "@src/model/Appointment";
import "@src/model/MedicinInstruction";
import "@src/model/Prescription";
import "@src/model/TestRecommendation";
import { IConfirmInput, IReferredPaymentInput } from "@src/types/appointment";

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

const removeById = async (id: unknown) => {
  await Appointment.findByIdAndDelete(id);
};

const findByTransactionId = (transactionId: string) => Appointment.findOne({ transactionId });

const findAllItems = () => Appointment.find().sort("-createdAt").populate(details);

const findItemById = (id: string) => Appointment.findById(id).populate(details);

/** The doctor accepts a request: the appointment moves from the request list to their own. */
const confirm = async ({ id, reqApplyedID, ...changes }: IConfirmInput & { id: string }) => {
  const appointment = await Appointment.findByIdAndUpdate(id, { $set: changes as object }, { new: true });
  await doctorService.addAppointment(appointment!.doctor, appointment!._id);
  await applyForAppointmentService.removeById(reqApplyedID);
  await doctorService.removeRequest(appointment!.doctor, reqApplyedID);
  return appointment;
};

const complete = async (id: string) => {
  await Appointment.findByIdAndUpdate(id, { $set: { status: "completed" } });
};

const cancel = async (id: unknown) => {
  await Appointment.findByIdAndUpdate(id, { $set: { status: "cancelled" } });
};

const setReferredPayment = async (id: string, { referredPayment }: IReferredPaymentInput) => {
  await Appointment.findByIdAndUpdate(id, { $set: { referredPayment } as object });
};

/** Delete for good; the medical record keeps a trace. */
const removeItem = async (id: string) => {
  const deleted = await Appointment.findByIdAndDelete(id);
  if (deleted) await medicalRecordService.archive(id);
};

const appointmentService = {
  findAllItems,
  findItemById,
  confirm,
  complete,
  cancel,
  setReferredPayment,
  removeItem,
  exists,
  findIdsByParticipant,
  create,
  removeById,
  findByTransactionId,
};

export default appointmentService;
