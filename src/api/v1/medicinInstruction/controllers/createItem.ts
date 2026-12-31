import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { ICreateMedicinInput } from "@src/types/medicinInstruction";

const createItem = async (req: Request<{}, {}, ICreateMedicinInput>, res: Response, next: NextFunction) => {
  try {
    const medicine = await prescriptionService.addMedicine(req.body);
    res.status(200).json(medicine);
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
