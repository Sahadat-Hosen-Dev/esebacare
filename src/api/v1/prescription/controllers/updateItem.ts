import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { IPath } from "@src/types/common";
import { IUpdatePrescriptionInput } from "@src/types/prescription";

const updateItem = async (req: Request<IPath, {}, IUpdatePrescriptionInput>, res: Response, next: NextFunction) => {
  try {
    await prescriptionService.updateItem(req.params.id, req.body);
    res.status(200).json({ message: "Updated Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateItem;
