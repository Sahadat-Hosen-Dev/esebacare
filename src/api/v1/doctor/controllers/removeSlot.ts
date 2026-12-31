import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";

const removeSlot = async (req: Request<{ id: string; scheduleID: string; slotID: string }>, res: Response, next: NextFunction) => {
  try {
    await doctorService.removeSlot(req.params.id, req.params.scheduleID, req.params.slotID);
    res.status(200).json({ message: "Slot deleted successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeSlot;
