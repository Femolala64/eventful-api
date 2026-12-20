import express from "express";
import { Request, Response, NextFunction } from "express";
import authRoutes from "./routes/auth.routes";
import eventRoutes from "./routes/event.routes";
import paymentRoutes from "./routes/payment.routes";
import ticketRoutes from "./routes/ticket.routes";
import reminderRoutes from "./routes/reminder.routes";
import analyticsRoutes from "./routes/analytics.routes";
import shareRoutes from "./routes/share.routes";
import { rateLimit } from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./docs/swagger";
import cors from "cors";

const app = express();
app.use(cors());
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);
app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/tickets", ticketRoutes);
app.use("/api/v1/reminders", reminderRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/share", shareRoutes);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});
app.get("/", (req, res) => {
  res.json({
    name: "Eventful API",
    version: "1.0.0",
    health: "/health",
  });
});
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({
    success: false,
    message: "Something went wrong",
  });
});

export default app;
