import mongoose from "mongoose";
import env from "@src/config/env";
import logger from "@src/infra/logger";

const connectDB = async () => {
  await mongoose.connect(env.databaseUrl);
  logger.info("Database connected");
};

export default connectDB;
