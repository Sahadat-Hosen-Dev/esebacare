import { NextFunction, Request, Response } from "express";
import testRecommendationService from "@src/lib/testRecommendation";
import { IPath } from "@src/types/common";

const updateResult = async (req: Request<IPath>, res: Response, next: NextFunction) => {
  try {
    const updatedTest = await testRecommendationService.uploadResult(req.params.id, req.file?.path);
    res.status(200).json({ message: "Updated Successfully", updatedTest });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateResult;
