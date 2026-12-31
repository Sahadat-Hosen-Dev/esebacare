import { Types } from "mongoose";
import { z } from "zod";
import prescriptionValidations from "@src/validations/prescription";

export interface IPrescription {
  /** Short number shown on the printout */
  ref: string;
  problem: string;
  temperature: string;
  blood_presure: string;
  palse: string;
  r_r: string;
  lungs: string;
  others: string;
  comments: string;
  advice: string;
  followUp: string;
  medicinInstructions: Types.ObjectId[];
}

export type ICreatePrescriptionInput = z.infer<typeof prescriptionValidations.createSchema>;
export type IUpdatePrescriptionInput = z.infer<typeof prescriptionValidations.updateSchema>;
