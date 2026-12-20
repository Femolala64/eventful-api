import { Schema, model, Types } from "mongoose";

export interface IReminder {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  ticketId?: Types.ObjectId;
  sendAt: Date;
  sent: boolean;
}

const reminderSchema = new Schema<IReminder>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
      ref: "User",
    },
    eventId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
      ref: "Event",
    },
    ticketId: {
      type: Schema.Types.ObjectId,
      index: true,
      ref: "Ticket",
    },
    sendAt: {
      type: Date,
      required: true,
      index: true,
    },
    sent: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export default model<IReminder>("Reminder", reminderSchema);
