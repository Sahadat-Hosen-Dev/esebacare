import { z } from "zod";
import { objectId } from "@src/validations/shared";

const value = z.unknown().optional();

const updateSchema = z.object({ medicinName: value, dosage: value, frequency: value, duration: value });

const createSchema = updateSchema.extend({ prescriptionID: objectId("prescriptionID") });

const medicinInstructionValidations = { createSchema, updateSchema };

export default medicinInstructionValidations;
