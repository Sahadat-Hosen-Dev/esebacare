import rateLimit from "express-rate-limit";

/** `max` requests per client address in the window. Each call has its own counter. */
const limit = (max: number, windowMinutes = 15) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again later." },
  });

export default limit;
