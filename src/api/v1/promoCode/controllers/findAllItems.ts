import { NextFunction, Request, Response } from "express";
import promoCodeService from "@src/lib/promoCode";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const promoCodes = await promoCodeService.findAllItems();
    res.status(200).json(promoCodes);
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
