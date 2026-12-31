import { NextFunction, Request, Response } from "express";
import testRecommendationService from "@src/lib/testRecommendation";
import { ICreateTestInput } from "@src/types/testRecommendation";

const createItem = async (req: Request<{}, {}, ICreateTestInput>, res: Response, next: NextFunction) => {
  try {
    const test = await testRecommendationService.create(req.body);
    res.status(200).json(test);
  } catch (e: unknown) {
    next(e);
  }
};

export default createItem;
