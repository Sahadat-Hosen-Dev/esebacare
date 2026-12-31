import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IDoctorProfileInput } from "@src/types/doctor";

const updateProfile = async (req: Request<IPath, {}, IDoctorProfileInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await doctorService.updateProfile({ id: req.params.id, user: req.user!, profile: req.body }));
  } catch (e: unknown) {
    next(e);
  }
};

export default updateProfile;
