import { NextFunction, Request, Response } from "express";
import blogService from "@src/lib/blog";
import { IBlogInput } from "@src/types/blog";

const createItem = async (req: Request<{}, {}, IBlogInput>, res: Response, next: NextFunction) => {
  try {
    await blogService.create(req.body, req.file?.path);
    res.status(201).json({ message: "created successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
