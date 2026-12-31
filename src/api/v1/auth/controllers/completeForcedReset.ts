import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { ICompleteForcedResetInput } from "@src/types/auth";

const completeForcedReset = async (
  req: Request<{}, {}, ICompleteForcedResetInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await authService.completeForcedReset(req.body);
    res.status(200).json({ success: true, user, message: "Password updated successfully." });
  } catch (e: unknown) {
    next(e);
  }
};

export default completeForcedReset;
