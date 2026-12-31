import { NextFunction, Request, Response } from "express";
import userService from "@src/lib/user";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const removeItem = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await userService.removeItem({ id: req.params.id, currentUserId: String(req.user!._id) });
    res.status(200).json({ message: "User Deleted Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeItem;
