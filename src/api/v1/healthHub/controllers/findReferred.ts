import { NextFunction, Request, Response } from "express";
import healthHubService from "@src/lib/healthHub";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const findReferred = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const appointments = await healthHubService.findReferred({ id: req.params.id, user: req.user! });
    res.status(200).json(appointments);
  } catch (e: unknown) {
    next(e);
  }
};

export default findReferred;
