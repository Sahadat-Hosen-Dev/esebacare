import express from "express";
import applyMiddleware from "@src/middleware";
import errorHandler from "@src/middleware/errorHandler";
import routes from "@src/routes";

const app = express();

// Express 4 behaviour that the old routes rely on
app.set("query parser", "extended");

applyMiddleware(app);

app.get("/health", (_req, res) => {
  res.send("Health is Good!");
});

app.use(routes);
app.use(errorHandler);

export default app;
