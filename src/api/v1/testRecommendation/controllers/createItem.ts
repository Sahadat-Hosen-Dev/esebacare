import { NextFunction, Request, Response } from "express";
import testRecommendationService from "@src/lib/testRecommendation";
import { AuthUser } from "@src/types/auth";
import { ICreateTestInput } from "@src/types/testRecommendation";

const createItem = async (req: Request<{}, {}, ICreateTestInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const test = await testRecommendationService.create({ ...req.body, user: req.user! });
    res.status(200).json(test);
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
