import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { IPath } from "@src/types/common";

const complete = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    await appointmentService.complete(req.params.id);
    res.status(200).json({ success: true, message: "updated status" });
  } catch (e: unknown) {
    next(e);
  }
};

export default complete;
