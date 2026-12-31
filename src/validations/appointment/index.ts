import { z } from "zod";

// Values are passed on as sent; the Mongoose schema casts them.
const value = z.unknown().optional();

const confirmSchema = z.object({
  date: value,
  time: value,
  googleMeetLink: value,
  status: value,
  reqApplyedID: z.string().optional(),
});

const referredPaymentSchema = z.object({ referredPayment: value });

const appointmentValidations = { confirmSchema, referredPaymentSchema };

export default appointmentValidations;
