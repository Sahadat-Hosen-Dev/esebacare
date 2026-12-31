import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";

const cancel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await paymentService.discard(req.query as Record<string, string>);
    res.redirect(`${process.env.FRONT_END_BASE_URL}/cancel`);
  } catch (e: unknown) {
    next(e);
  }
};

export default cancel;
