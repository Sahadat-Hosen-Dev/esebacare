import { NextFunction, Request, Response } from "express";
import userService from "@src/lib/user";
import { IPath } from "@src/types/common";

const removeItem = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    await userService.removeItem({ id: req.params.id });
    res.status(200).json({ message: "User Deleted Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeItem;
