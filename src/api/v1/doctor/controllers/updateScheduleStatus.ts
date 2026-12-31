import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { IScheduleStatusInput } from "@src/types/doctor";

const updateScheduleStatus = async (req: Request<{}, {}, IScheduleStatusInput>, res: Response, next: NextFunction) => {
  try {
    const changed = await doctorService.setScheduleStatus(req.body);
    res.status(200).json({ message: changed ? "Slot status updated successfully" : "No slot found or already updated" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateScheduleStatus;
