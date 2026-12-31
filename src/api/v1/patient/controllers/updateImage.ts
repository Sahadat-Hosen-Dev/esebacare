import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { IPath } from "@src/types/common";

const updateImage = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    await patientService.updateImage(req.params.id, req.file?.path);
    res.status(200).json({ message: "update successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateImage;
