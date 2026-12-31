import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";

const findAllReferred = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await appointmentService.findAllReferred());
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllReferred;
