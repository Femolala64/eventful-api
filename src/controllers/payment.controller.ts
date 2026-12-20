import { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";
import Event from "../models/event.model";
import Payment from "../models/payment.model";
import Ticket from "../models/ticket.model";
import User from "../models/user.model";
import { initializePayment, verifyPayment } from "../services/paystack.service";
import { isValidObjectId } from "mongoose";
import { generateQrDataUrl } from "../services/qr.service";
import { createRemindersForTicket } from "../services/reminder.service";

export const startPayment = async function (
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }
    const { eventId } = req.body;
    if (!eventId || !isValidObjectId(eventId)) {
      return res.status(400).json({
        success: false,
        message: "A valid event id is required",
      });
    }
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "A valid event id is required",
      });
    }
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    const reference = `evt-${randomUUID()}`;
    // Written before Paystack is called, so a failure mid-request still leaves a
    // record to reconcile against rather than a real payment with nothing on our side.
    await Payment.create({
      reference,
      amount: event.price,
      eventId,
      eventeeId: req.user.userId,
    });
    const authorizationUrl = await initializePayment(
      user.email,
      event.price,
      reference,
    );
    return res.status(200).json({
      success: true,
      message: "Payment initialized",
      data: {
        authorizationUrl,
        reference,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const confirmPayment = async function (
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const reference = req.params.reference;
    if (typeof reference !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid reference",
      });
    }
    const payment = await Payment.findOne({
      reference,
    });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }
    // Paystack returns the browser here and people refresh. Without this guard,
    // one payment issues a second ticket.
    if (payment.status === "success") {
      let ticket = await Ticket.findOne({ paymentId: payment._id });
      if (!ticket) {
        ticket = await Ticket.create({
          eventId: payment.eventId,
          eventeeId: payment.eventeeId,
          paymentId: payment._id,
          qrToken: randomUUID(),
        });
      }
      const qrCode = await generateQrDataUrl(ticket.qrToken);
      return res.status(200).json({
        success: true,
        message: "Payment already verified",
        data: { payment, ticket, qrCode },
      });
    }
    const data = await verifyPayment(reference);
    if (data.status !== "success") {
      payment.status = "failed";
      await payment.save();
      return res.status(400).json({
        success: false,
        message: "Payment not successful",
      });
    }
    if (data.amount !== payment.amount * 100) {
      payment.status = "failed";
      await payment.save();
      return res.status(400).json({
        success: false,
        message: "Payment amount mismatch",
      });
    }
    payment.status = "success";
    payment.paidAt = new Date();
    await payment.save();

    const ticket = await Ticket.create({
      eventId: payment.eventId,
      eventeeId: payment.eventeeId,
      paymentId: payment._id,
      qrToken: randomUUID(),
    });

    const event = await Event.findById(payment.eventId);
    if (event) {
      await createRemindersForTicket(
        payment.eventeeId.toString(),
        payment.eventId.toString(),
        ticket._id.toString(),
        event.startsAt,
        event.reminderOffsets,
      );
    }
    const qrCode = await generateQrDataUrl(ticket.qrToken);

    return res.status(201).json({
      success: true,
      message: "Payment verified",
      data: { payment, ticket, qrCode },
    });
  } catch (error) {
    return next(error);
  }
};
