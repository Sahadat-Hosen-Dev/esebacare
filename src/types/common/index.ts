import { z } from "zod";
import sharedValidations from "@src/validations/shared";

export type IPath = z.infer<typeof sharedValidations.pathSchema>;
