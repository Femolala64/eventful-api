import dotenv from "dotenv";
import connectDB from "./config/db";
import { startReminderJob } from "./jobs/reminder.jobs";
dotenv.config();

import app from "./app";

const PORT = process.env.PORT || 3000;

connectDB();
startReminderJob();
app.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));
