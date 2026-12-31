import { Types } from "mongoose";
import { z } from "zod";
import medicalRecordValidations from "@src/validations/medicalRecord";

export interface IMedicalRecord {
  _id: Types.ObjectId;
  /** The appointment this record keeps */
  medicalRecord?: Types.ObjectId;
}

export type IMedicalRecordInput = z.infer<typeof medicalRecordValidations.medicalRecordSchema>;
