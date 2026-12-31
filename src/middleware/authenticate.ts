import { NextFunction, Response } from "express";
import tokenService from "@src/lib/token";
import userService from "@src/lib/user";
import { AuthenticatedRequest } from "@src/types/auth";
import error from "@src/utils/error";

// Status codes and messages are what the frontend gets today
const authenticate = async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return next(error(400, "Bad Request", "Authentication failed"));
  }

  try {
    const { id } = tokenService.verifyToken(token);
    const user = await userService.findById(id);
    if (!user) {
      return next(error(400, "Bad Request", "Unauthorized"));
    }
    req.user = user;
    next();
  } catch (e: unknown) {
    next(e);
  }
};

export default authenticate;
