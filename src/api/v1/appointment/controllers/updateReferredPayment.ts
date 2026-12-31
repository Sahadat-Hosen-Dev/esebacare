import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { IPath } from "@src/types/common";
import { IReferredPaymentInput } from "@src/types/appointment";

const updateReferredPayment = async (req: Request<IPath, {}, IReferredPaymentInput>, res: Response, next: NextFunction) => {
  try {
    await appointmentService.setReferredPayment(req.params.id, req.body);
    res.status(200).json({ success: true, message: "updated referredPayment" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateReferredPayment;
