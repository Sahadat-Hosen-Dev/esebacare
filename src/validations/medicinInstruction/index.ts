import { z } from "zod";

const value = z.unknown().optional();

const updateSchema = z.object({ medicinName: value, dosage: value, frequency: value, duration: value });

const createSchema = updateSchema.extend({ prescriptionID: z.string() });

const medicinInstructionValidations = { createSchema, updateSchema };

export default medicinInstructionValidations;
