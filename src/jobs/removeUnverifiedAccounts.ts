import cron from "node-cron";
import logger from "@src/infra/logger";
import authService from "@src/lib/auth";

const removeUnverifiedAccounts = () => {
  cron.schedule("*/30 * * * *", () => {
    authService.removeUnverifiedAccounts().catch((e) => logger.error("Removing unverified accounts failed", e));
  });
};

export default removeUnverifiedAccounts;
