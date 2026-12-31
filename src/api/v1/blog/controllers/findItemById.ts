import { NextFunction, Request, Response } from "express";
import blogService from "@src/lib/blog";
import { IPath } from "@src/types/common";

const findItemById = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    const blog = await blogService.findItemById(req.params.id);
    res.status(200).json(blog);
  } catch (e: unknown) {
    next(e);
  }
};

export default findItemById;
