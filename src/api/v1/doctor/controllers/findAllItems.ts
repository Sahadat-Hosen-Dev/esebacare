import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await doctorService.findAllItems());
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
