import { NextFunction, Request, Response } from "express";
import healthHubService from "@src/lib/healthHub";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const hub = await healthHubService.findItemById({ id: req.params.id, user: req.user! });
    res.status(200).json(hub);
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
