import { Schema, model } from "mongoose";
import { IMedicalRecord } from "@src/types/medicalRecord";

const medicalRecordSchema = new Schema<IMedicalRecord>({
  medicalRecord: { type: Schema.Types.ObjectId, ref: "Appointment" },
});

const MedicalRecord = model<IMedicalRecord>("MedicalRecord", medicalRecordSchema);

export default MedicalRecord;
