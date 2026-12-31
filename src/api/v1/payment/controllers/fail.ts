import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";
import { ITransaction } from "@src/types/payment";

const fail = async (req: Request<{}, {}, ITransaction>, res: Response, next: NextFunction) => {
  try {
    await paymentService.discard(req.body);
    res.redirect(`${process.env.FRONT_END_BASE_URL}/fail`);
  } catch (e: unknown) {
    next(e);
  }
};

export default fail;
