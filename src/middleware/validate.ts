import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

type RequestPart = "body" | "query" | "params";

/** Check one part of the request and replace it with the parsed value. */
const validate =
  (schema: ZodType, part: RequestPart = "body") =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[part] ?? {});

    if (!result.success) {
      const [issue] = result.error.issues;
      res.status(400).json({ field: issue.path.join("."), message: issue.message });
      return;
    }

    // In Express 5 `req.query` re-parses the URL on every read, so assigning to it is lost
    Object.defineProperty(req, part, {
      value: result.data,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    next();
  };

export default validate;
