import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { IPath } from "@src/types/common";
import { IProfileInput } from "@src/types/patient";

const updateProfile = async (req: Request<IPath, {}, IProfileInput>, res: Response, next: NextFunction) => {
  try {
    const updatedPatient = await patientService.updateProfile(req.params.id, req.body);
    res.status(200).json({ message: "Patient updated successfully", updatedPatient });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateProfile;
