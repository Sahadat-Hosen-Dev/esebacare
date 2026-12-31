import { CustomError } from "./error";

export const isCustomError = (err: unknown): err is CustomError =>
  err instanceof Error &&
  typeof (err as Partial<CustomError>).code === "number" &&
  typeof (err as Partial<CustomError>).error === "string";
