import appointmentService from "@src/lib/appointment";
import medicinInstructionService from "@src/lib/medicinInstruction";
import Prescription from "@src/model/Prescription";
import { ICreateMedicinInput, IUpdateMedicinInput } from "@src/types/medicinInstruction";
import { ICreatePrescriptionInput, IUpdatePrescriptionInput } from "@src/types/prescription";
import { AuthUser } from "@src/types/auth";
import error from "@src/utils/error";
import { Id } from "@src/types/common";

type Actor = { user: AuthUser };

const findAppointment = async (prescriptionId: Id) => {
  const appointment = await appointmentService.findByPrescription(prescriptionId);
  if (!appointment) throw error(404, "Not Found", "Prescription not found");
  return appointment;
};

/** Only the doctor of the prescription's appointment may write it. */
const assertDoctor = async (prescriptionId: Id, user: AuthUser) => {
  const appointment = await findAppointment(prescriptionId);
  await appointmentService.findForDoctor(appointment._id, user);
};

const create = async ({ user, problem, appointmentID }: ICreatePrescriptionInput & Actor) => {
  const appointment = await appointmentService.findForDoctor(appointmentID, user);
  if (appointment.prescription) throw error(400, "Bad Request", "Already create an prescription");

  const prescription = await Prescription.create({ problem } as object);
  await appointmentService.setPrescription(appointmentID, prescription._id);
  return prescription;
};

const findItemById = async ({ id, user }: { id: string } & Actor) => {
  const appointment = await findAppointment(id);
  await appointmentService.findForParticipant(appointment._id, user);
  return Prescription.findById(id).populate("medicinInstructions");
};

const updateItem = async ({ id, user, updatedData }: IUpdatePrescriptionInput & { id: string } & Actor) => {
  await assertDoctor(id, user);
  await Prescription.findByIdAndUpdate(id, { $set: updatedData as object });
};

const removeItem = async ({ id, user }: { id: string } & Actor) => {
  await assertDoctor(id, user);
  await Prescription.findByIdAndDelete(id);
};

/** The prescription a medicine belongs to must be the doctor's own. */
const assertMedicineDoctor = async (medicineId: string, user: AuthUser) => {
  const prescription = await Prescription.findOne({ medicinInstructions: medicineId });
  if (!prescription) throw error(404, "Not Found", "Medicine not found");
  await assertDoctor(prescription._id, user);
};

const addMedicine = async ({ user, prescriptionID, ...data }: ICreateMedicinInput & Actor) => {
  await assertDoctor(prescriptionID, user);
  const medicine = await medicinInstructionService.create(data);
  await Prescription.findByIdAndUpdate(prescriptionID, { $push: { medicinInstructions: medicine._id } });
  return medicine;
};

const updateMedicine = async ({ id, user, data }: { id: string; data: IUpdateMedicinInput } & Actor) => {
  await assertMedicineDoctor(id, user);
  return medicinInstructionService.updateItem(id, data);
};

const removeMedicine = async ({ id, user }: { id: string } & Actor) => {
  await assertMedicineDoctor(id, user);
  await medicinInstructionService.removeItem(id);
};

const prescriptionService = {
  create,
  findItemById,
  updateItem,
  removeItem,
  addMedicine,
  updateMedicine,
  removeMedicine,
};

export default prescriptionService;
