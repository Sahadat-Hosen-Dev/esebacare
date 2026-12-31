import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IUpdatePrescriptionInput } from "@src/types/prescription";

const updateItem = async (req: Request<IPath, {}, IUpdatePrescriptionInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await prescriptionService.updateItem({ ...req.body, id: req.params.id, user: req.user! });
    res.status(200).json({ message: "Updated Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateItem;
