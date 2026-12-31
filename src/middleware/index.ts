import path from "node:path";
import helmet from "helmet";
import express, { Application } from "express";
import morgan from "morgan";
import swaggerUI from "swagger-ui-express";
import YAML from "yamljs";
import corsMiddleware from "./cors";
import setCorrelationId from "./setCorrelationId";

// Resolved from this file, so it works from src/ and dist/ whatever the working directory is
const swaggerFile = path.resolve(__dirname, "../../swagger.yaml");

const applyMiddleware = (app: Application) => {
  app.use(setCorrelationId);
  app.use(helmet());
  app.use(corsMiddleware);
  app.use(express.json());
  // Express 5 leaves req.body undefined without a body; the old routes expect {}
  app.use((req, _res, next) => {
    req.body ??= {};
    next();
  });
  if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));
  app.use("/docs", swaggerUI.serve, swaggerUI.setup(YAML.load(swaggerFile)));
};

export default applyMiddleware;
