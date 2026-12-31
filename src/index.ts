import env from "@src/config/env"; // keep first
import mongoose from "mongoose";
import app from "@src/app";
import connectDB from "@src/db";
import logger from "@src/infra/logger";
import removeUnverifiedAccounts from "@src/jobs/removeUnverifiedAccounts";
import authService from "@src/lib/auth";

const start = async () => {
  await connectDB();

  await authService.seedAdmin(env.admin);

  removeUnverifiedAccounts();
  const server = app.listen(env.port, () => logger.info(`server is running on port ${env.port}`));

  // Finish open requests before stopping; give up after 10 seconds
  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
};

start().catch((e) => {
  logger.error("Server failed to start", e);
  process.exit(1);
});
