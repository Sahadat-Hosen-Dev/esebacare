import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { IPath } from "@src/types/common";
import { IUpdateMedicinInput } from "@src/types/medicinInstruction";

const updateItem = async (req: Request<IPath, {}, IUpdateMedicinInput>, res: Response, next: NextFunction) => {
  try {
    const updatedMedicin = await prescriptionService.updateMedicine(req.params.id, req.body);
    res.status(200).json({ message: "Updated Successfully", updatedMedicin });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateItem;
