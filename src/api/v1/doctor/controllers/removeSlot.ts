import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";

const removeSlot = async (req: Request<{ id: string; scheduleID: string; slotID: string }> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await doctorService.removeSlot({ ...req.params, user: req.user! });
    res.status(200).json({ message: "Slot deleted successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeSlot;
