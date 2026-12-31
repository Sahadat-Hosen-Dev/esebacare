import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IUpdateMedicinInput } from "@src/types/medicinInstruction";

const updateItem = async (req: Request<IPath, {}, IUpdateMedicinInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const updatedMedicin = await prescriptionService.updateMedicine({ id: req.params.id, user: req.user!, data: req.body });
    res.status(200).json({ message: "Updated Successfully", updatedMedicin });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateItem;
