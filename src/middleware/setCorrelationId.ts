import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";

const KEY = "x-correlation-id";

const setCorrelationId = (req: Request, res: Response, next: NextFunction) => {
  const correlationId = req.get(KEY) || randomUUID();
  req.headers[KEY] = correlationId;
  res.set(KEY, correlationId);
  next();
};

export default setCorrelationId;
