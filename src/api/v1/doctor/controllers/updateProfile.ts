import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { IPath } from "@src/types/common";
import { IDoctorProfileInput } from "@src/types/doctor";

const updateProfile = async (req: Request<IPath, {}, IDoctorProfileInput>, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await doctorService.updateProfile(req.params.id, req.body));
  } catch (e: unknown) {
    next(e);
  }
};

export default updateProfile;
