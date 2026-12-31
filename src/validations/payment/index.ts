import mongoose from "mongoose";
import { z } from "zod";

const message = "Invalid Data! All Filled must be required.";
const required = z.custom<string | number>((value) => Boolean(value), message);
const optional = z.union([z.string(), z.number()]).nullish();
const id = z.string(message).refine((value) => mongoose.isValidObjectId(value), message);

const bookingFields = {
  doctorID: id,
  scheduleID: id,
  slotID: id,
  timeValue: required,
  dateValue: required,
  age: required,
  dateOfBirth: required,
  fullName: required,
  gender: required,
  height: required,
  weight: required,
};

const initPaymentSchema = z.object({ ...bookingFields, totalFee: required });
const freeBookingSchema = z.object({ ...bookingFields, totalFee: optional });

// Posted by SSLCommerz. val_id goes into a URL, so only plain characters are allowed
const transactionSchema = z.object({ tran_id: z.string().min(1) });
const successSchema = transactionSchema.extend({ val_id: z.string().regex(/^[\w-]+$/) });
const ipnSchema = transactionSchema.extend({
  val_id: z.string().regex(/^[\w-]+$/).optional(),
  status: z.string().optional(),
});

const paymentValidations = {
  initPaymentSchema,
  freeBookingSchema,
  transactionSchema,
  successSchema,
  ipnSchema,
};

export default paymentValidations;
