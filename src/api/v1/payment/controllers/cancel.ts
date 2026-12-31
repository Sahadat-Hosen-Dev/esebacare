import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";
import { ITransaction } from "@src/types/payment";

const cancel = async (req: Request<{}, {}, ITransaction>, res: Response, next: NextFunction) => {
  try {
    await paymentService.discard(req.body);
    res.redirect(`${process.env.FRONT_END_BASE_URL}/cancel`);
  } catch (e: unknown) {
    next(e);
  }
};

export default cancel;
