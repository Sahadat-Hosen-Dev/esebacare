import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { AuthUser } from "@src/types/auth";

const findAllItems = async (req: Request & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const appointments = await appointmentService.findAllItems(req.user!);
    res.status(200).json(appointments);
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
