import { createLogger, format, transports } from "winston";

// Add file or remote transports here. Features only import `logger`.
const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  silent: process.env.NODE_ENV === "test",
  format: format.combine(format.errors({ stack: true }), format.timestamp(), format.json()),
  transports: [new transports.Console()],
});

export default logger;
