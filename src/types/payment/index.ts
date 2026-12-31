import { z } from "zod";
import paymentValidations from "@src/validations/payment";

export type IInitPaymentInput = z.infer<typeof paymentValidations.initPaymentSchema>;
export type IBookingInput = z.infer<typeof paymentValidations.freeBookingSchema>;

export interface ISlot {
  doctorID: string;
  scheduleID: string;
  slotID: string;
}
