import appointmentService from "@src/lib/appointment";
import medicinInstructionService from "@src/lib/medicinInstruction";
import Prescription from "@src/model/Prescription";
import { ICreateMedicinInput, IUpdateMedicinInput } from "@src/types/medicinInstruction";
import { ICreatePrescriptionInput, IUpdatePrescriptionInput } from "@src/types/prescription";
import error from "@src/utils/error";

const create = async ({ problem, appointmentID }: ICreatePrescriptionInput) => {
  const prescription = await Prescription.create({ problem } as object);
  if (await appointmentService.findPrescriptionId(appointmentID)) {
    throw error(400, "Bad Request", "Already create an prescription");
  }
  await appointmentService.setPrescription(appointmentID, prescription._id);
  return prescription;
};

const findItemById = (id: string) => Prescription.findById(id).populate("medicinInstructions");

const updateItem = async (id: string, { updatedData }: IUpdatePrescriptionInput) => {
  await Prescription.findByIdAndUpdate(id, { $set: updatedData as object });
};

const removeItem = async (id: string) => {
  await Prescription.findByIdAndDelete(id);
};

const addMedicine = async ({ prescriptionID, ...data }: ICreateMedicinInput) => {
  const medicine = await medicinInstructionService.create(data);
  await Prescription.findByIdAndUpdate(prescriptionID, { $push: { medicinInstructions: medicine._id } });
  return medicine;
};

const updateMedicine = (id: string, data: IUpdateMedicinInput) => medicinInstructionService.updateItem(id, data);

const removeMedicine = (id: string) => medicinInstructionService.removeItem(id);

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
