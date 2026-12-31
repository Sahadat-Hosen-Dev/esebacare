import { Types } from "mongoose";
import { z } from "zod";
import healthHubValidations from "@src/validations/healthHub";

export interface IHealthHub {
  /** Same as the user's id */
  _id: string;
  profile?: string;
  nid?: string;
  pharmacyName?: string;
  phanmacyReg?: string;
  country?: string;
  division?: string;
  district?: string;
  upazila?: string;
  category?: string;
  description?: string;
  pharmacyImage?: string;
  payment?: { service?: "bKash" | "Nagad" | "Rocket" | "Bank"; number?: string };
  phone?: string;
  status: "pending" | "approved" | "disabled" | "suspended";
  facilities?: string;
  appointments: Types.ObjectId[];
}

export type IUpdateHealthHubInput = z.infer<typeof healthHubValidations.updateSchema>;
