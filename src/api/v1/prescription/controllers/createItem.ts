import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { ICreatePrescriptionInput } from "@src/types/prescription";

const createItem = async (req: Request<{}, {}, ICreatePrescriptionInput>, res: Response, next: NextFunction) => {
  try {
    const prescription = await prescriptionService.create(req.body);
    res.status(200).json(prescription);
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
