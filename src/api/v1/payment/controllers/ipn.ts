import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";
import { IIpn } from "@src/types/payment";

const ipn = async (req: Request<{}, {}, IIpn>, res: Response, next: NextFunction) => {
  try {
    await paymentService.handleIpn(req.body);
    res.status(200).json({ message: "Received" });
  } catch (e: unknown) {
    next(e);
  }
};

export default ipn;
