import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";

const success = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as Record<string, string>;
    await paymentService.confirm(query as never);
    res.redirect(`${process.env.FRONT_END_BASE_URL}/success/${query.transactionId}`);
  } catch (e: unknown) {
    next(e);
  }
};

export default success;
