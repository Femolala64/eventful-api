import express from "express";
import authRoutes from "./routes/auth.routes";

const app = express();

app.use(express.json());
app.use("/api/v1/auth", authRoutes);

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

export default app;
