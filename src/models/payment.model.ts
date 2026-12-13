import { Schema, model, Types } from "mongoose";

export interface IPayment {
  reference: string;
  amount: number;
  status: "pending" | "success" | "failed";
  eventId: Types.ObjectId;
  eventeeId: Types.ObjectId;
  paidAt?: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
    },
    eventeeId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

export default model<IPayment>("Payment", paymentSchema);
