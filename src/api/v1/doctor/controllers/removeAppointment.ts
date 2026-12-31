import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { IPath } from "@src/types/common";
import { IDoctorRemoveAppointmentInput } from "@src/types/doctor";

const removeAppointment = async (req: Request<IPath, {}, IDoctorRemoveAppointmentInput>, res: Response, next: NextFunction) => {
  try {
    await doctorService.detachAppointment(req.params.id, req.body.appointmentID);
    res.status(200).json({ message: "Updated Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeAppointment;
