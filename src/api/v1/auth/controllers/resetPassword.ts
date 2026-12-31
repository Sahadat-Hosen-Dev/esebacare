import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { IResetPasswordInput } from "@src/types/auth";

const resetPassword = async (
  req: Request<{ resetToken: string }, {}, IResetPasswordInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { resetToken } = req.params;
    res.status(200).json(await authService.resetPassword({ resetToken, ...req.body }));
  } catch (e: unknown) {
    next(e);
  }
};

export default resetPassword;
