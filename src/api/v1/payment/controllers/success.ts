import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";
import { ISuccessCallback } from "@src/types/payment";

const success = async (req: Request<{}, {}, ISuccessCallback>, res: Response, next: NextFunction) => {
  try {
    const front = process.env.FRONT_END_BASE_URL;
    const paid = await paymentService.confirm(req.body);
    res.redirect(paid ? `${front}/success/${encodeURIComponent(req.body.tran_id)}` : `${front}/fail`);
  } catch (e: unknown) {
    next(e);
  }
};

export default success;
