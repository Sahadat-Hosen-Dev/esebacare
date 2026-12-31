import { z } from "zod";
import { objectId } from "@src/validations/shared";

const medicalRecordSchema = z.object({ appointmentID: objectId("appointmentID") });

const medicalRecordValidations = { medicalRecordSchema };

export default medicalRecordValidations;
