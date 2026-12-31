import { NextFunction, Request, Response } from "express";
import patientService from "@src/lib/patient";
import { IPath } from "@src/types/common";
import { IRemoveAppointmentInput } from "@src/types/patient";

const removeAppointment = async (req: Request<IPath, {}, IRemoveAppointmentInput>, res: Response, next: NextFunction) => {
  try {
    await patientService.detachAppointment(req.params.id, req.body.appointmentID);
    res.status(200).json({ message: "Updated Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeAppointment;
