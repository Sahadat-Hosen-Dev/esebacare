import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { AuthUser, ICompleteForcedResetInput } from "@src/types/auth";

const completeForcedReset = async (
  req: Request<{}, {}, ICompleteForcedResetInput> & { user?: AuthUser },
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await authService.completeForcedReset({ ...req.body, user: req.user! });
    res.status(200).json({ success: true, user, message: "Password updated successfully." });
  } catch (e: unknown) {
    next(e);
  }
};

export default completeForcedReset;
