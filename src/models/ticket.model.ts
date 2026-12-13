import { Schema, model, Types } from "mongoose";

export interface ITicket {
  eventId: Types.ObjectId;
  eventeeId: Types.ObjectId;
  paymentId: Types.ObjectId;
  qrToken: string;
  scannedAt?: Date;
}

const ticketSchema = new Schema<ITicket>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    eventeeId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
      index: true,
    },
    qrToken: {
      type: String,
      unique: true,
      required: true,
    },
    scannedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

export default model<ITicket>("Ticket", ticketSchema);
