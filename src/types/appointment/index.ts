import { Types } from "mongoose";
import { z } from "zod";
import appointmentValidations from "@src/validations/appointment";

export interface IPatientDetails {
  fullName?: string;
  dateOfBirth?: Date;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
}

export interface IAppointment {
  date?: Date;
  time?: string;
  googleMeetLink?: string;
  patientDetails?: IPatientDetails;
  status: string;
  patient?: Types.ObjectId;
  doctor?: Types.ObjectId;
  testRecommendation: Types.ObjectId[];
  prescription?: Types.ObjectId;
  referenceHealhtHubID?: Types.ObjectId;
  referredPayment: boolean;
  transactionId?: string;
  /** The booked slot, so a payment callback does not have to trust its URL */
  scheduleID?: string;
  slotID?: string;
  totalFee?: number;
}

export interface IApplyForAppointment {
  date?: Date;
  time?: string;
  doctorID?: string;
  appointmentID?: string;
  patientDetails?: IPatientDetails;
  status: string;
}

export type IConfirmInput = z.infer<typeof appointmentValidations.confirmSchema>;
export type IReferredPaymentInput = z.infer<typeof appointmentValidations.referredPaymentSchema>;
