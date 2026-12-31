import { z } from "zod";
import { objectId } from "@src/validations/shared";

// Values are passed on as sent; the Mongoose schema casts them. Other fields are dropped.
const value = z.unknown().optional();
const profileSchema = z.object({
  firstName: value,
  lastName: value,
  phone: value,
  address: value,
  dateOfBirth: value,
  gender: value,
  blood: value,
  age: value,
  height: value,
  weight: value,
});

const removeAppointmentSchema = z.object({ appointmentID: objectId("appointmentID") });

const patientValidations = { profileSchema, removeAppointmentSchema };

export default patientValidations;
