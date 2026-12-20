import { NextFunction, Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import Event from "../models/event.model";

export const getShareLinks = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { eventId } = req.params;

    // 1. Validate eventId
    if (typeof eventId !== "string" || !isValidObjectId(eventId)) {
      res.status(400).json({
        success: false,
        message: "Invalid eventId",
      });
      return;
    }

    // 2. Load the event
    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({
        success: false,
        message: "Event not found",
      });
      return;
    }

    // 3. Build share data
    const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const eventUrl = `${baseUrl}/api/v1/events/${event._id}`;
    const text = `${event.title} — ${event.venue}, ${event.startsAt.toDateString()}`;

    const encodedUrl = encodeURIComponent(eventUrl);
    const encodedText = encodeURIComponent(text);

    res.status(200).json({
      success: true,
      message: "Share links",
      data: {
        eventUrl,
        twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
        linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      },
    });
  } catch (error) {
    return next(error);
  }
};
