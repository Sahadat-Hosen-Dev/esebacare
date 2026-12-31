import { NextFunction, Request, Response } from "express";
import testRecommendationService from "@src/lib/testRecommendation";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const updateResult = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const updatedTest = await testRecommendationService.uploadResult({ id: req.params.id, user: req.user!, filePath: req.file?.path });
    res.status(200).json({ message: "Updated Successfully", updatedTest });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateResult;
