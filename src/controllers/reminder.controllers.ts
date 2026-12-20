import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import Reminder from "../models/reminder.model";
import Ticket from "../models/ticket.model";
import { isValidObjectId } from "mongoose";

export const createReminder = async (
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

    const { eventId, sendAt } = req.body;
    if (!eventId || !sendAt) {
      res.status(400).json({
        success: false,
        message: "eventId and sendAt are required",
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      res.status(400).json({
        success: false,
        message: "Invalid eventId",
      });
      return;
    }

    const when = new Date(sendAt);
    if (isNaN(when.getTime())) {
      res.status(400).json({
        success: false,
        message: "Invalid sendAt date",
      });
      return;
    }
    if (when <= new Date()) {
      res.status(400).json({
        success: false,
        message: "Reminder must be in the future",
      });
      return;
    }

    const ticket = await Ticket.findOne({
      eventId,
      eventeeId: req.user.userId,
    });

    if (!ticket) {
      res.status(403).json({
        success: false,
        message: "You do not have a ticket for this event",
      });
      return;
    }

    const reminder = await Reminder.create({
      userId: req.user.userId,
      eventId,
      ticketId: ticket._id,
      sendAt: when,
    });

    res.status(201).json({
      success: true,
      message: "Reminders are set",
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET MY REMINDERS
// ─────────────────────────────────────────────
export const getMyReminders = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const reminders = await Reminder.find({ userId: req.user.userId })
      .populate("eventId")
      .sort({ sendAt: 1 });

    res.status(200).json({
      success: true,
      message: "Here are your reminders",
      data: reminders,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// DELETE REMINDER
// ─────────────────────────────────────────────
export const deleteReminder = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid reminder id",
      });
      return;
    }

    const reminder = await Reminder.findById(id);

    if (!reminder) {
      res.status(404).json({
        success: false,
        message: "Reminder not found",
      });
      return;
    }

    if (reminder.userId.toString() !== req.user.userId) {
      res.status(403).json({
        success: false,
        message: "You can only delete your own reminders",
      });
      return;
    }

    await reminder.deleteOne();

    res.status(200).json({
      success: true,
      message: "Reminder deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
