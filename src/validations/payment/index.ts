import { z } from "zod";

const message = "Invalid Data! All Filled must be required.";
const required = z.custom<string | number>((value) => Boolean(value), message);
const optional = z.union([z.string(), z.number()]).nullish();

const bookingFields = {
  doctorID: required,
  scheduleID: required,
  slotID: required,
  timeValue: required,
  dateValue: required,
  age: required,
  dateOfBirth: required,
  fullName: required,
  gender: required,
  height: required,
  weight: required,
  patientID: z.string().nullish().default(""),
  referenceHealhtHubID: z.string().nullish().default(""),
};

const initPaymentSchema = z.object({ ...bookingFields, totalFee: required });
const freeBookingSchema = z.object({ ...bookingFields, totalFee: optional });

const paymentValidations = { initPaymentSchema, freeBookingSchema };

export default paymentValidations;
