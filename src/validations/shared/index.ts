import mongoose from "mongoose";
import { z } from "zod";

/** objectId("category_id") -> message "Invalid category_id" */
export const objectId = (field = "id") =>
  z.string().refine((val) => mongoose.isValidObjectId(val), { message: `Invalid ${field}` });

const pathSchema = z.object({ id: objectId() });

const sharedValidations = { pathSchema };

export default sharedValidations;
