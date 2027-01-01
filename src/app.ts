import express from "express";
import mongoose from "mongoose";
import applyMiddleware from "@src/middleware";
import errorHandler from "@src/middleware/errorHandler";
import routes from "@src/routes";

const app = express();

// Express 4 behaviour that the old routes rely on
app.set("query parser", "extended");

// Behind a reverse proxy, set to the number of proxies so rate limits see the real client
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 0);

applyMiddleware(app);

app.get("/health", (_req, res) => {
  if (mongoose.connection.readyState !== 1)
    return void res.status(503).send("Database unavailable");
  res.send("Health is Good! now your api works.");
});

app.use(routes);
app.use(errorHandler);

export default app;
