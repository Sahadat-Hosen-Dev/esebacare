import { NextFunction, Request, Response } from "express";
import medicalRecordService from "@src/lib/medicalRecord";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await medicalRecordService.findAllItems());
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
