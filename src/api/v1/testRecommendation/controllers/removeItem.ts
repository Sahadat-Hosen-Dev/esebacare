import { NextFunction, Request, Response } from "express";
import testRecommendationService from "@src/lib/testRecommendation";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const removeItem = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await testRecommendationService.removeItem({ id: req.params.id, user: req.user! });
    res.status(200).json({ message: "Deleted Successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default removeItem;
