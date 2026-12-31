import { NextFunction, Request, Response } from "express";
import healthHubService from "@src/lib/healthHub";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const hubs = await healthHubService.findAllItems();
    res.status(200).json(hubs);
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
