import { z } from "zod";

const medicalRecordSchema = z.object({ appointmentID: z.string().optional() });

const medicalRecordValidations = { medicalRecordSchema };

export default medicalRecordValidations;
