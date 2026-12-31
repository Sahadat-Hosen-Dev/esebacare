import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IProfileInput } from "@src/types/patient";

const updateProfile = async (req: Request<IPath, {}, IProfileInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const updatedPatient = await patientService.updateProfile({ id: req.params.id, user: req.user!, profile: req.body });
    res.status(200).json({ message: "Patient updated successfully", updatedPatient });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateProfile;
