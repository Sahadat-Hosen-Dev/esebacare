import { NextFunction, Request, Response } from "express";
import appointmentService from "@src/lib/appointment";
import { IPath } from "@src/types/common";
import { IConfirmInput } from "@src/types/appointment";

const confirm = async (req: Request<IPath, {}, IConfirmInput>, res: Response, next: NextFunction) => {
  try {
    const updatedAppointment = await appointmentService.confirm({ ...req.body, id: req.params.id });
    res.status(200).json({ message: "Updated Successfully", updatedAppointment });
  } catch (e: unknown) {
    next(e);
  }
};

export default confirm;
