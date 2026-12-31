import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const appointment = await appointmentService.findItemById({ id: req.params.id, user: req.user! });
    res.status(200).json(appointment);
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
