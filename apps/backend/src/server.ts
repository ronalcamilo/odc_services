import http from "node:http";

import { ApolloServer, type ApolloServerPlugin } from "@apollo/server";
import { ApolloServerPluginLandingPageDisabled } from "@apollo/server/plugin/disabled";
import { expressMiddleware } from "@as-integrations/express4";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { Server as SocketIOServer } from "socket.io";

import { env } from "./config/env.js";
import { buildContext, type AppContext } from "./graphql/context.js";
import { mustChangePasswordPlugin } from "./graphql/plugins/mustChangePassword.js";
import { sentryPlugin } from "./graphql/plugins/sentry.js";
import { schema } from "./graphql/schema.js";
import { setIO } from "./lib/io.js";
import { verifyAccessToken } from "./lib/jwt.js";
import { logger } from "./lib/logger.js";
import { initSentry, Sentry, shouldReportToSentry } from "./lib/sentry.js";

export async function createServer() {
  initSentry();

  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === "production",
      crossOriginEmbedderPolicy: env.NODE_ENV === "production",
    }),
  );

  const allowedOrigins = env.CORS_ORIGINS_LIST;
  app.use(
    cors({
      origin: (origin, cb) => {
        // Allow same-origin/non-browser requests (no Origin header).
        if (!origin) return cb(null, true);
        if (allowedOrigins.includes(origin)) return cb(null, true);
        cb(new Error(`CORS: origin ${origin} not allowed`));
      },
      credentials: true,
    }),
  );
  app.use(express.json());

  const httpServer = http.createServer(app);

  const apolloPlugins: ApolloServerPlugin<AppContext>[] = [sentryPlugin, mustChangePasswordPlugin];
  if (env.NODE_ENV === "production") {
    apolloPlugins.push(ApolloServerPluginLandingPageDisabled());
  }

  const apollo = new ApolloServer<AppContext>({
    schema,
    plugins: apolloPlugins,
    introspection: env.NODE_ENV !== "production",
  });
  await apollo.start();

  const graphqlLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_GLOBAL_WINDOW_MS,
    max: env.RATE_LIMIT_GLOBAL_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      errors: [
        {
          message: "Too many requests",
          extensions: { code: "TOO_MANY_REQUESTS", http: { status: 429 } },
        },
      ],
    },
  });
  app.use("/graphql", graphqlLimiter);

  app.use(
    "/graphql",
    expressMiddleware<AppContext>(apollo, {
      context: async ({ req }) => buildContext({ req }),
    }),
  );

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : env.CORS_ORIGIN,
      credentials: true,
    },
  });
  setIO(io);

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) {
        next(new Error("Missing auth token"));
        return;
      }
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.userId;
      next();
    } catch (err) {
      logger.debug({ err }, "socket auth failed");
      next(new Error("Invalid auth token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string | undefined;
    if (!userId) {
      socket.disconnect(true);
      return;
    }
    void socket.join(`user:${userId}`);
    logger.info({ userId, socketId: socket.id }, "socket connected");

    socket.on("ping", (_, ack: (msg: string) => void) => {
      if (typeof ack === "function") ack("pong");
    });

    socket.on("disconnect", (reason) => {
      logger.debug({ userId, socketId: socket.id, reason }, "socket disconnected");
    });
  });

  app.use(
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      if (shouldReportToSentry(err)) Sentry.captureException(err);
      logger.error({ err }, "express error");
      res.status(500).json({ error: "Internal server error" });
    },
  );

  return { app, httpServer, apollo, io };
}
