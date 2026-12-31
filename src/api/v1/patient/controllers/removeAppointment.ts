import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IRemoveAppointmentInput } from "@src/types/patient";

const removeAppointment = async (req: Request<IPath, {}, IRemoveAppointmentInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await patientService.detachAppointment({ id: req.params.id, user: req.user!, ...req.body });
    res.status(200).json({ message: "Updated Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeAppointment;
