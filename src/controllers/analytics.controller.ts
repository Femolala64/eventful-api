import { Request, Response, NextFunction } from "express";
import { Types, isValidObjectId } from "mongoose";
import Event from "../models/event.model";
import Ticket from "../models/ticket.model";
import Payment from "../models/payment.model";

export const getEventAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !isValidObjectId(eventId)) {
      res.status(400).json({
        success: false,
        message: "Invalid eventId",
      });
      return;
    }

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({
        success: false,
        message: "Event not found",
      });
      return;
    }

    if (event.creatorId.toString() !== req.user.userId.toString()) {
      res.status(403).json({
        success: false,
        message: "You do not own this event",
      });
      return;
    }

    const ticketsSold = await Ticket.countDocuments({ eventId });

    const attended = await Ticket.countDocuments({
      eventId,
      scannedAt: { $ne: null },
    });

    const revenueResult = await Payment.aggregate([
      {
        $match: {
          eventId: new Types.ObjectId(eventId),
          status: "success",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const revenue = revenueResult[0]?.total ?? 0;

    const attendanceRate = ticketsSold
      ? Number(((attended / ticketsSold) * 100).toFixed(2))
      : 0;

    res.status(200).json({
      success: true,
      message: "Event analytics",
      data: {
        event: event.title,
        ticketsSold,
        attended,
        attendanceRate,
        revenue,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET CREATOR SUMMARY  (all their events)
// ─────────────────────────────────────────────
export const getCreatorSummary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    // 1. All events owned by the creator
    const events = await Event.find({ creatorId: req.user.userId });
    const totalEvents = events.length;

    if (totalEvents === 0) {
      res.status(200).json({
        success: true,
        message: "Creator summary",
        data: {
          totalEvents: 0,
          totalTicketsSold: 0,
          totalAttended: 0,
          totalRevenue: 0,
          averageAttendanceRate: 0,
        },
      });
      return;
    }

    // 2. Collect all event IDs
    const eventIds = events.map((e) => e._id);

    // 3. Total tickets sold across all events
    const totalTicketsSold = await Ticket.countDocuments({
      eventId: { $in: eventIds },
    });

    // 4. Total attended across all events
    const totalAttended = await Ticket.countDocuments({
      eventId: { $in: eventIds },
      scannedAt: { $ne: null },
    });

    // 5. Total revenue across all events
    const revenueResult = await Payment.aggregate([
      {
        $match: {
          eventId: { $in: eventIds },
          status: "success",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const totalRevenue = revenueResult[0]?.total ?? 0;

    // 6. Average attendance rate
    const averageAttendanceRate = totalTicketsSold
      ? Number(((totalAttended / totalTicketsSold) * 100).toFixed(2))
      : 0;

    res.status(200).json({
      success: true,
      message: "Creator summary",
      data: {
        totalEvents,
        totalTicketsSold,
        totalAttended,
        totalRevenue,
        averageAttendanceRate,
      },
    });
  } catch (error) {
    next(error);
  }
};
