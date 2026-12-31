import cors from "cors";

const origin = (url: string) => {
  try {
    return new URL(url.trim()).origin;
  } catch {
    return undefined;
  }
};

/** The frontend, plus any extra origins (comma separated) in CORS_ORIGINS. */
const allowed = [process.env.FRONT_END_BASE_URL, ...(process.env.CORS_ORIGINS ?? "").split(",")]
  .map((url) => (url ? origin(url) : undefined))
  .filter((url): url is string => Boolean(url));

export default cors({ origin: allowed });
