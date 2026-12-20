import Reminder from "../models/reminder.model";

export async function createRemindersForTicket(
  userId: string,
  eventId: string,
  ticketId: string,
  startsAt: Date,
  offsets: number[],
) {
  const now = Date.now();

  const rows = offsets
    .map((offset) => new Date(startsAt.getTime() - offset * 60 * 1000))
    .filter((sendAt) => sendAt.getTime() > now)
    .map((sendAt) => ({ userId, eventId, ticketId, sendAt }));
  if (rows.length === 0) {
    return [];
  }

  const created = await Reminder.insertMany(rows);
  return created;
}
