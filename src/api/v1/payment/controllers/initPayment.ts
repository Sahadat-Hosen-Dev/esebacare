import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";
import { AuthUser } from "@src/types/auth";
import { IInitPaymentInput } from "@src/types/payment";

const initPayment = async (
  req: Request<{}, {}, IInitPaymentInput> & { user?: AuthUser },
  res: Response,
  next: NextFunction,
) => {
  try {
    res.status(200).json(await paymentService.initPayment({ ...req.body, user: req.user! }));
  } catch (e: unknown) {
    next(e);
  }
};

export default initPayment;
