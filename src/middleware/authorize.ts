import { NextFunction, Response } from "express";
import { AuthenticatedRequest, Role } from "@src/types/auth";
import error from "@src/utils/error";

/** Role check. Use after `authenticate`. Ownership is checked in the service. */
const authorize =
  (roles: Role[] = ["admin"]) =>
  (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(error(403, "Forbidden", "Permission Denied"));
    }
    next();
  };

export default authorize;
