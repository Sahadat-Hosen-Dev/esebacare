import { Types } from "mongoose";
import { z } from "zod";
import promoCodeValidations from "@src/validations/promoCode";

export interface IPromoCode {
  creatorId?: Types.ObjectId;
  code: string;
  percentage?: number;
}

export type ICreatePromoInput = z.infer<typeof promoCodeValidations.createSchema>;
export type IUpdatePromoInput = z.infer<typeof promoCodeValidations.updateSchema>;
export type IApplyPromoInput = z.infer<typeof promoCodeValidations.applySchema>;
