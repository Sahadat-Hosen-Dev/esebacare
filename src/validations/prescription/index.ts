import { z } from "zod";
import { objectId } from "@src/validations/shared";

// Values are passed on as sent; the Mongoose schema casts them. Other fields are dropped.
const value = z.unknown().optional();

const createSchema = z.object({ problem: value, appointmentID: objectId("appointmentID") });

const updateSchema = z.object({
  updatedData: z
    .object({
      problem: value,
      temperature: value,
      blood_presure: value,
      palse: value,
      r_r: value,
      lungs: value,
      others: value,
      comments: value,
      advice: value,
      followUp: value,
    })
    .default({}),
});

const prescriptionValidations = { createSchema, updateSchema };

export default prescriptionValidations;
