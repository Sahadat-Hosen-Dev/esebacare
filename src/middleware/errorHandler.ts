import { NextFunction, Request, Response } from "express";
import logger from "@src/infra/logger";
import { isCustomError } from "@src/utils/commonTypeGuards";

/** The one place that writes error responses: `{ message, field? }`, as the frontend expects. */
const errorHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);

  const e = err as { status?: number; message?: string; stack?: string };
  const tooLarge = (err as { code?: string })?.code === "LIMIT_FILE_SIZE";
  const status = isCustomError(err) ? err.code : tooLarge ? 413 : e?.status || 500;
  const message = e?.message || "Server Error Occurred";
  // Only messages written for the user leave the server with a 500
  const shown = status >= 500 && !isCustomError(err) ? "Server Error Occurred" : message;

  logger.log(status >= 500 ? "error" : "warn", message, {
    status,
    correlationId: req.get("x-correlation-id"),
    method: req.method,
    path: req.path,
    stack: status >= 500 ? e?.stack : undefined,
  });

  res.status(status).json({ message: shown, field: isCustomError(err) ? err.field : undefined });
};

export default errorHandler;
