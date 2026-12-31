import { z } from "zod";
import medicinInstructionValidations from "@src/validations/medicinInstruction";

export interface IMedicinInstruction {
  medicinName?: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
}

export type ICreateMedicinInput = z.infer<typeof medicinInstructionValidations.createSchema>;
export type IUpdateMedicinInput = z.infer<typeof medicinInstructionValidations.updateSchema>;
