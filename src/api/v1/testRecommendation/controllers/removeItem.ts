import { NextFunction, Request, Response } from "express";
import testRecommendationService from "@src/lib/testRecommendation";
import { IPath } from "@src/types/common";

const removeItem = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    await testRecommendationService.removeItem(req.params.id);
    res.status(200).json({ message: "Deleted Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeItem;
