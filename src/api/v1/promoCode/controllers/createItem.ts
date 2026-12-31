import { NextFunction, Request, Response } from "express";
import promoCodeService from "@src/lib/promoCode";
import { ICreatePromoInput } from "@src/types/promoCode";

const createItem = async (req: Request<{}, {}, ICreatePromoInput>, res: Response, next: NextFunction) => {
  try {
    const newPromoCode = await promoCodeService.create(req.body);
    res.status(200).json({ message: "promoCode created successfully", newPromoCode });
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
