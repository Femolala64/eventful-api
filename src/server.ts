import dotenv from "dotenv";
import connectDB from "./config/db";
dotenv.config();

import app from "./app";

const PORT = process.env.PORT || 3000;

connectDB();
app.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));
