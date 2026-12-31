import { z } from "zod";

// Values are passed on as sent; the Mongoose schema casts them. Other fields are dropped.
const value = z.unknown().optional();

const profileSchema = z.object({
  firstName: value,
  lastName: value,
  dateOfBirth: value,
  mobile: value,
  nidOrPassport: value,
  nationality: value,
  gender: value,
  fee: value,
  organization: value,
  biography: value,
  address: value,
  title: value,
  designation: value,
  bmdcNumber: value,
  bmdcExpiryDate: value,
  degrees: value,
  speciality: value,
  yearOfExperience: value,
  isValid: value,
});

const scheduleSchema = z.object({ schedule: z.array(z.unknown(), "Schedule is required") });

const scheduleStatusSchema = z.object({ doctorID: z.string(), scheduleID: z.string(), status: value });

const slotStatusSchema = scheduleStatusSchema.extend({ slotID: z.string(), time: value });

const removeAppointmentSchema = z.object({ appointmentID: z.string().optional() });

const doctorValidations = {
  profileSchema,
  scheduleSchema,
  scheduleStatusSchema,
  slotStatusSchema,
  removeAppointmentSchema,
};

export default doctorValidations;
