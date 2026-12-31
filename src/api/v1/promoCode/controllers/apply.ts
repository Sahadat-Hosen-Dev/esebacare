import { NextFunction, Request, Response } from "express";
import promoCodeService from "@src/lib/promoCode";
import { AuthUser } from "@src/types/auth";
import { IApplyPromoInput } from "@src/types/promoCode";

const apply = async (req: Request<{}, {}, IApplyPromoInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const result = await promoCodeService.apply({ code: req.body.code, user: req.user! });
    // The frontend reads `valid`, which the error format does not carry
    if (!result) return void res.status(400).json({ valid: false, message: "Invalid promo code" });
    res.status(200).json(result);
  } catch (e: unknown) {
    next(e);
  }
};

export default apply;
