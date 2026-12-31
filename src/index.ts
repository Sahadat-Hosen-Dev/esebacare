import env from "@src/config/env"; // keep first
import app from "@src/app";
import connectDB from "@src/db";
import logger from "@src/infra/logger";
import removeUnverifiedAccounts from "@src/jobs/removeUnverifiedAccounts";
import authService from "@src/lib/auth";

const start = async () => {
  await connectDB();

  await authService.seedAdmin(env.admin);

  removeUnverifiedAccounts();
  app.listen(env.port, () => logger.info(`server is running on port ${env.port}`));
};

start().catch((e) => {
  logger.error("Server failed to start", e);
  process.exit(1);
});
