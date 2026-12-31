import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const removeItem = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await patientService.removeItem({ id: req.params.id, user: req.user! });
    res.status(200).json({ message: "Deleted Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeItem;
