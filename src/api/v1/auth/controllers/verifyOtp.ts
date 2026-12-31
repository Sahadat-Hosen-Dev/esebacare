import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { IVerifyOtpInput } from "@src/types/auth";

const verifyOtp = async (req: Request<{}, {}, IVerifyOtpInput>, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await authService.verifyOtp(req.body));
  } catch (e: unknown) {
    next(e);
  }
};

export default verifyOtp;
