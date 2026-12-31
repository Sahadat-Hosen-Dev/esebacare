import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const complete = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await appointmentService.complete({ id: req.params.id, user: req.user! });
    res.status(200).json({ success: true, message: "updated status" });
  } catch (e: unknown) {
    next(e);
  }
};

export default complete;
