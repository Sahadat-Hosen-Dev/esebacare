import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";

const createSlot = async (req: Request<{ id: string; scheduleID: string }>, res: Response, next: NextFunction) => {
  try {
    await doctorService.addSlot(req.params.id, req.params.scheduleID);
    res.status(200).json({ message: "slot added successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default createSlot;
