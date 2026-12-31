import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IDoctorRemoveAppointmentInput } from "@src/types/doctor";

const removeAppointment = async (req: Request<IPath, {}, IDoctorRemoveAppointmentInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await doctorService.detachAppointment({ id: req.params.id, user: req.user!, ...req.body });
    res.status(200).json({ message: "Updated Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeAppointment;
