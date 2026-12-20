import cron from "node-cron";
import Reminder from "../models/reminder.model";

export function startReminderJob() {
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();
      // Condition-based rather than clock-based: on a host that sleeps when idle, a
      // missed tick is picked up on the next pass instead of being lost.
      const dueReminders = await Reminder.find({
        sent: false,
        sendAt: { $lte: now },
      })
        .populate("userId")
        .populate("eventId");

      if (dueReminders.length === 0) return;

      for (const reminder of dueReminders) {
        const event = reminder.eventId as unknown as {
          title?: string;
        } | null;
        const user = reminder.userId as unknown as {
          email?: string;
        } | null;
        const eventTitle = event?.title ?? "Unknown event";
        const userEmail = user?.email ?? "Unknown user";

        console.log(
          `Sending reminder → Event: "${eventTitle}" | User: ${userEmail} | Scheduled: ${reminder.sendAt}`,
        );

        reminder.sent = true;
        await reminder.save();
      }

      console.log(`Processed ${dueReminders.length} reminder(s)`);
    } catch (error) {
      console.error("Error in reminder job:", error);
    }
  });

  console.log("Reminder job started (runs every minute)");
}
