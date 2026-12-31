import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import userService from "@src/lib/user";

const findRequested = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const userIds = await userService.findVerifiedIds();
    res.status(200).json(await doctorService.findRequested(userIds));
  } catch (e: unknown) {
    next(e);
  }
};

export default findRequested;
