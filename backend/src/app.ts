import express from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { allowedOrigins, env, isTest } from "./config/env.js";
import { apiLimiter } from "./middlewares/rateLimit.js";
import { errorHandler, notFound } from "./middlewares/error.js";
import routes from "./routes/index.js";
import { paddleWebhook } from "./modules/payments/payment.controller.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests and configured browser origins.
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  }),
);

// Paddle webhooks need the untouched request body to verify their signature,
// so this route is registered before the JSON parser (and outside the rate limiter).
app.post("/api/v1/webhooks/paddle", express.raw({ type: "*/*", limit: "1mb" }), paddleWebhook);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(compression());

if (!isTest) {
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
}

app.get("/", (_req, res) => {
  res.json({
    success: true,
    service: "Lumen Eye Care API",
    version: "1.0.0",
    health: "/api/v1/health",
  });
});

app.use("/api/v1", apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
