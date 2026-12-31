import { NextFunction, Request, Response } from "express";
import doctorService from "@src/lib/doctor";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await doctorService.findItemById(req.params.id));
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
