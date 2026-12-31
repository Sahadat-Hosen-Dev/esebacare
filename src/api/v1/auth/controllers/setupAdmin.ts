import { NextFunction, Request, Response } from "express";
import authService from "@src/lib/auth";
import { ISetupAdminInput } from "@src/types/auth";

const setupAdmin = async (req: Request<{}, {}, ISetupAdminInput>, res: Response, next: NextFunction) => {
  try {
    await authService.setupAdmin(req.body);
    res.status(201).json({ message: "Admin created" });
  } catch (e: unknown) {
    next(e);
  }
};

export default setupAdmin;
