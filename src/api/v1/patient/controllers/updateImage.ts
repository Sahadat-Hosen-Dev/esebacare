import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const updateImage = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await patientService.updateImage({ id: req.params.id, user: req.user!, filePath: req.file?.path });
    res.status(200).json({ message: "update successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateImage;
