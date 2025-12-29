import express from "express";
import cors from "cors";
import helmet from "helmet";

import logRoutes from "./routes/logRoutes.js";
import authRoutes from "./routes/auth.js"
import diagnoseRoutes from "./routes/diagnose.js";
import adminRoutes from "./routes/admin.js";
import cron from "node-cron";
import pool from "./config/db.js";
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());

const swaggerSpec = swaggerJsdoc({
  swaggerDefinition: {
    openapi: "3.0.0",
    info: { title: "Re-log System API", version: "1.0.0" },
  },
  apis: ["./routes/*.js", "./controllers/*.js"], // update patterns if needed
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/health", (req, res) =>
  res.json({ status: "OK", timestamp: new Date() })
);

app.use("/api/auth", authRoutes)
app.use("/api/logs", logRoutes);
app.use("/api/diagnose", diagnoseRoutes);
app.use("/api/admin", adminRoutes);

const PORT = process.env.PORT || 3000;

// run daily at 02:00
cron.schedule("0 2 * * *", async () => {
  try {
    const retentionDays = parseInt(process.env.LOG_RETENTION_DAYS) || 30;
    const q = `DELETE FROM logs WHERE timestamp < now() - ($1 || ' days')::interval`;
    const { rowCount } = await pool.query(q, [retentionDays]);
    console.log(
      `Log retention: deleted ${rowCount} rows older than ${retentionDays} days`
    );
  } catch (err) {
    console.error("Log retention error", err);
  }
});

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

// app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
export default app;
