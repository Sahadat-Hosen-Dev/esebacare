import { NextFunction, Request, Response } from "express";
import medicalRecordService from "@src/lib/medicalRecord";
import { IMedicalRecordInput } from "@src/types/medicalRecord";

const create = async (req: Request<{}, {}, IMedicalRecordInput>, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await medicalRecordService.create(req.body.appointmentID));
  } catch (e: unknown) {
    next(e);
  }
};

export default create;
