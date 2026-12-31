import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { AuthUser } from "@src/types/auth";
import { ICreatePrescriptionInput } from "@src/types/prescription";

const createItem = async (req: Request<{}, {}, ICreatePrescriptionInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const prescription = await prescriptionService.create({ ...req.body, user: req.user! });
    res.status(200).json(prescription);
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
