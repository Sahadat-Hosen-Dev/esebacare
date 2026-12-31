import { Types } from "mongoose";
import { z } from "zod";
import patientValidations from "@src/validations/patient";

export interface IPatient {
  /** Same as the user's id */
  _id: string;
  profile?: {
    firstName?: string;
    lastName?: string;
    phone?: number;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    blood?: string;
    age?: number;
    height?: number;
    weight?: number;
  };
  appointments: Types.ObjectId[];
  image?: string;
  /** Last promo code applied; bookings are priced from it */
  appliedPromoCode?: string;
}

export type IProfileInput = z.infer<typeof patientValidations.profileSchema>;
export type IRemoveAppointmentInput = z.infer<typeof patientValidations.removeAppointmentSchema>;
