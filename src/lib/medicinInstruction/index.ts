import MedicinInstruction from "@src/model/MedicinInstruction";
import { IUpdateMedicinInput } from "@src/types/medicinInstruction";

const create = (data: IUpdateMedicinInput) => MedicinInstruction.create(data as object);

const updateItem = (id: string, data: IUpdateMedicinInput) =>
  MedicinInstruction.findByIdAndUpdate(id, { $set: data as object }, { returnDocument: "after" });

const removeItem = async (id: string) => {
  await MedicinInstruction.findByIdAndDelete(id);
};

const medicinInstructionService = { create, updateItem, removeItem };

export default medicinInstructionService;
