import { NextFunction, Request, Response } from "express";
import logger from "@src/infra/logger";
import authService from "@src/lib/auth";
import { IRegisterInput } from "@src/types/auth";

const register = async (req: Request<{}, {}, IRegisterInput>, res: Response, next: NextFunction) => {
  try {
    const registration = await authService.register(req.body);

    res.status(200).json({
      success: true,
      message: "Registration received. Please check your email for verification CODE.",
    });

    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    authService
      .completeRegistration(registration, req.body, {
        profile: files?.profile?.[0]?.path,
        signature: files?.signature?.[0]?.path,
      })
      .catch((e) => logger.error("Completing the registration failed", e));
  } catch (e: unknown) {
    next(e);
  }
};

export default register;
