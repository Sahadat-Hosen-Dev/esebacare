import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IScheduleInput } from "@src/types/doctor";

const updateSchedule = async (req: Request<IPath, {}, IScheduleInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await doctorService.setSchedule({ id: req.params.id, user: req.user!, schedule: req.body.schedule }));
  } catch (e: unknown) {
    next(e);
  }
};

export default updateSchedule;
