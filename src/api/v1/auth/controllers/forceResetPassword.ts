import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { IForceResetInput } from "@src/types/auth";
import { IPath } from "@src/types/common";

const forceResetPassword = async (req: Request<IPath, {}, IForceResetInput>, res: Response, next: NextFunction) => {
  try {
    await authService.forceResetPassword({ id: req.params.id, ...req.body });
    res.status(200).json({ success: true, message: "Temporary password set. User will be prompted to reset on login." });
  } catch (e: unknown) {
    next(e);
  }
};

export default forceResetPassword;
