import { Types } from "mongoose";
import { z } from "zod";
import doctorValidations from "@src/validations/doctor";

export interface IDoctorSlot {
  _id: Types.ObjectId;
  status: "available" | "booked" | "unavailable";
  time: string;
}

export interface IDaySchedule {
  _id: Types.ObjectId;
  date: Date;
  status?: "available" | "busy";
  slots: Types.DocumentArray<IDoctorSlot>;
}

export interface IDoctor {
  /** Same as the user's id */
  _id: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  mobile?: number;
  nidOrPassport?: string;
  nationality?: string;
  gender?: string;
  fee?: number;
  organization?: string;
  biography?: string;
  address?: string;
  title?: string;
  bmdcNumber?: string;
  bmdcExpiryDate?: string;
  degrees?: string;
  speciality?: string;
  yearOfExperience?: number;
  document?: string;
  profile?: string;
  signature?: string;
  isValid: boolean;
  applyForAppointments: Types.ObjectId[];
  appointments: Types.ObjectId[];
  schedule: Types.DocumentArray<IDaySchedule>;
}

export type IDoctorProfileInput = z.infer<typeof doctorValidations.profileSchema>;
export type IScheduleInput = z.infer<typeof doctorValidations.scheduleSchema>;
export type IScheduleStatusInput = z.infer<typeof doctorValidations.scheduleStatusSchema>;
export type ISlotStatusInput = z.infer<typeof doctorValidations.slotStatusSchema>;
export type IDoctorRemoveAppointmentInput = z.infer<typeof doctorValidations.removeAppointmentSchema>;
