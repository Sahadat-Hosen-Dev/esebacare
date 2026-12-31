import { z } from "zod";
import paymentValidations from "@src/validations/payment";

export type IInitPaymentInput = z.infer<typeof paymentValidations.initPaymentSchema>;
export type IBookingInput = z.infer<typeof paymentValidations.freeBookingSchema>;

export type ITransaction = z.infer<typeof paymentValidations.transactionSchema>;
export type ISuccessCallback = z.infer<typeof paymentValidations.successSchema>;
export type IIpn = z.infer<typeof paymentValidations.ipnSchema>;

export interface ISlot {
  doctorID: string;
  scheduleID: string;
  slotID: string;
}
