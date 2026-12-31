import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await patientService.findItemById({ id: req.params.id, user: req.user! }));
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
