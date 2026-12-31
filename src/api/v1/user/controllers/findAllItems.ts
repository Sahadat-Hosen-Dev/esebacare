import { NextFunction, Request, Response } from "express";
import userService from "@src/lib/user";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await userService.findAllItems());
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
