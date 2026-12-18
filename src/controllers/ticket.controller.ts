import { Request, Response, NextFunction } from "express";
import Ticket from "../models/ticket.model";
import Event from "../models/event.model";

export const verifyTicket = async function (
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
    const { qrToken } = req.body;
    if (!qrToken) {
      return res.status(400).json({
        success: false,
        message: "QrToken is required",
      });
    }
    const ticket = await Ticket.findOne({ qrToken });
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }
    const event = await Event.findById(ticket.eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    if (event.creatorId.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you do not own this event",
      });
    }
    if (ticket.scannedAt) {
      return res.status(409).json({
        success: false,
        message: "Ticket already used",
        scannedAt: ticket.scannedAt,
      });
    }
    ticket.scannedAt = new Date();
    await ticket.save();
    return res.status(200).json({
      success: true,
      message: "Ticket verified",
      data: { ticket },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyTickets = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const tickets = await Ticket.find({ eventeeId: req.user.userId }).populate(
      "eventId",
    );

    return res.status(200).json({
      success: true,
      message: "Here are your tickets",
      data: tickets,
    });
  } catch (error) {
    return next(error);
  }
};
