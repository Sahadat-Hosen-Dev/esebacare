import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const appointments = await appointmentService.findAllItems();
    res.status(200).json(appointments);
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
