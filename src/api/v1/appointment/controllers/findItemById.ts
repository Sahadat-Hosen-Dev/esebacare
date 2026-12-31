import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    const appointment = await appointmentService.findItemById(req.params.id);
    res.status(200).json(appointment);
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
