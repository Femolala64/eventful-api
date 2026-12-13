import { Schema, model, Types } from "mongoose";

export interface IEvent {
  title: string;
  description: string;
  venue: string;
  startsAt: Date;
  price: number;
  creatorId: Types.ObjectId;
  reminderOffsets: number[];
}

const eventSchema = new Schema<IEvent>(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    venue: {
      type: String,
      required: true,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reminderOffsets: { type: [Number], default: [] },
  },
  { timestamps: true },
);

export default model<IEvent>("Event", eventSchema);
