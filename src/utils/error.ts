export type CustomError = Error & { code: number; error: string; field?: string };

/** throw error(404, "Not Found", "Category not found") */
const error = (
  code: number,
  title: string,
  message = "Something went wrong",
  field?: string,
): CustomError => Object.assign(new Error(message), { code, error: title, field });

export default error;
