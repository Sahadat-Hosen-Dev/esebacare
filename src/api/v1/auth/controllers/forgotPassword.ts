import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { IForgotPasswordInput } from "@src/types/auth";

const forgotPassword = async (req: Request<{}, {}, IForgotPasswordInput>, res: Response, next: NextFunction) => {
  try {
    const { credential } = req.body;
    await authService.forgotPassword(credential);
    res.status(200).json({ success: true, message: `Your Reset URL send to ${credential}` });
  } catch (e: unknown) {
    next(e);
  }
};

export default forgotPassword;
