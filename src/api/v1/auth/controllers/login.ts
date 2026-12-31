import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { ILoginInput } from "@src/types/auth";

const login = async (req: Request<{}, {}, ILoginInput>, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await authService.login(req.body));
  } catch (e: unknown) {
    next(e);
  }
};

export default login;
