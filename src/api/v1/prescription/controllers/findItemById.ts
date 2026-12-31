import { NextFunction, Request, Response } from "express";
import prescriptionService from "@src/lib/prescription";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    const prescription = await prescriptionService.findItemById(req.params.id);
    res.status(200).json(prescription);
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
