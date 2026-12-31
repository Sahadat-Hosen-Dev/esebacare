import { Types } from "mongoose";
import { z } from "zod";
import sharedValidations from "@src/validations/shared";

export type IPath = z.infer<typeof sharedValidations.pathSchema>;

/** A document id, as a string from a request or as stored */
export type Id = string | Types.ObjectId;
