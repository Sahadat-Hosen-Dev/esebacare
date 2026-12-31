import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { IPath } from "@src/types/common";
import { IScheduleInput } from "@src/types/doctor";

const updateSchedule = async (req: Request<IPath, {}, IScheduleInput>, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await doctorService.setSchedule(req.params.id, req.body.schedule));
  } catch (e: unknown) {
    next(e);
  }
};

export default updateSchedule;
