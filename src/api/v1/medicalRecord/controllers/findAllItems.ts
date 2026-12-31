import { NextFunction, Request, Response } from "express";
import medicalRecordService from "@src/lib/medicalRecord";
import { AuthUser } from "@src/types/auth";

const findAllItems = async (req: Request & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await medicalRecordService.findAllItems(req.user!));
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
