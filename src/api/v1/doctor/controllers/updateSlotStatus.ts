import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";
import { ISlotStatusInput } from "@src/types/doctor";

const updateSlotStatus = async (req: Request<{}, {}, ISlotStatusInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const changed = await doctorService.setSlotStatus({ ...req.body, user: req.user! });
    res.status(200).json({ message: changed ? "Slot status updated successfully" : "No slot found or already updated" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateSlotStatus;
