import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";

const createSlot = async (req: Request<{ id: string; scheduleID: string }> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await doctorService.addSlot({ ...req.params, user: req.user! });
    res.status(200).json({ message: "slot added successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default createSlot;
