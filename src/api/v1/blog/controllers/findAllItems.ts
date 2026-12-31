import { NextFunction, Request, Response } from "express";
import blogService from "@src/lib/blog";

const findAllItems = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const blogs = await blogService.findAllItems();
    res.status(200).json(blogs);
  } catch (e: unknown) {
    next(e);
  }
};

export default findAllItems;
