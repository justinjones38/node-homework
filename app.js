const dotenv = require("dotenv").config();
const express = require("express");
const app = express();
const taskRouter = require("./routes/taskRoutes");
const router = require("./routes/userRoutes");
const analyticRouter = require("./routes/analyticRoutes")
const { errorHandler } = require("./middleware/error-handler");
const { notFound } = require("./middleware/not-found");
const prisma = require("./db/prisma");
const cookieParser = require("cookie-parser");

global.user_id = null;
global.users = [];
global.tasks = [];

app.set("trust proxy", 1);
const helmet = require("helmet");
const { xss } = require("express-xss-sanitizer");
const rateLimiter = require("express-rate-limit");

app.use(
  rateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
  }),
);

app.use(cookieParser());


app.use(express.json());

app.use(xss());
app.use("/api/users", router);

app.use(helmet());

app.use("/api/tasks", taskRouter)

app.use("/api/analytics", analyticRouter)

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    res
      .status(500)
      .json({ status: "error", db: "not connected", error: err.message });
  }
});

app.use(notFound);
app.use(errorHandler);

const server = app.listen(3000, () => console.log("Port running"));
let isShuttingDown = false;

async function shutdown(code = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log("Shutting down gracefully...");

  try {
    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    console.log("HTTP server closed.");

    // Close all PostgreSQL connections after the HTTP server has stopped.

    await prisma.$disconnect();
    console.log("Prisma disconnected");
  } catch (err) {
    console.error("Error during shutdown:", err);
    code = 1;
  } finally {
    process.exit(code);
  }
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

module.exports = { app, server};
