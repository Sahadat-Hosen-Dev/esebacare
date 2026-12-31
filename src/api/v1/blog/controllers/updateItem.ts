import { NextFunction, Request, Response } from "express";
import blogService from "@src/lib/blog";
import { IPath } from "@src/types/common";
import { IBlogInput } from "@src/types/blog";

const updateItem = async (req: Request<IPath, {}, IBlogInput>, res: Response, next: NextFunction) => {
  try {
    await blogService.updateItem(req.params.id, req.body, req.file?.path);
    res.status(200).json({ message: "updated successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateItem;
