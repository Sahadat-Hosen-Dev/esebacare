import { NextFunction, Request, Response } from "express";
import blogService from "@src/lib/blog";
import { IPath } from "@src/types/common";

const removeItem = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    await blogService.removeItem(req.params.id);
    res.status(200).json({ message: "Blog deleted successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeItem;
