import { Schema, model } from "mongoose";
import { IMedicinInstruction } from "@src/types/medicinInstruction";

const medicinInstruction = new Schema<IMedicinInstruction>({
  medicinName: String,
  dosage: String,
  frequency: String,
  duration: String,
});

const MedicinInstruction = model<IMedicinInstruction>("MedicinInstruction", medicinInstruction);

export default MedicinInstruction;
