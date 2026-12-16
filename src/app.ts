import express from "express";
import authRoutes from "./routes/auth.routes";
import eventRoutes from "./routes/event.routes";
import rateLimit from "express-rate-limit";

const app = express();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);
app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

export default app;
