import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const prescription = await prescriptionService.findItemById({ id: req.params.id, user: req.user! });
    res.status(200).json(prescription);
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
