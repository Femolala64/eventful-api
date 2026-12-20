import { Request, Response, NextFunction } from "express";
import Event from "../models/event.model";
import { isValidObjectId } from "mongoose";
import { cache } from "../utils/cache";
export const createEvent = async function (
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
    const { title, description, venue, startsAt, price, reminderOffsets } =
      req.body;

    if (
      !title ||
      !description ||
      !venue ||
      !startsAt ||
      price === undefined ||
      price === null
    ) {
      return res.status(400).json({
        success: false,
        message: "all fields required",
      });
    }
    if (typeof price !== "number" || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a non-negative number",
      });
    }
    const when = new Date(startsAt);
    if (isNaN(when.getTime())) {
      return res.status(400).json({
        success: false,
        message: "startsAt must be a valid date",
      });
    }
    if (reminderOffsets !== undefined) {
      if (
        !Array.isArray(reminderOffsets) ||
        reminderOffsets.some(
          (offset) => typeof offset !== "number" || offset < 0,
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "reminderOffsets must be an array of non-negative numbers",
        });
      }
    }
    const event = await Event.create({
      title,
      description,
      venue,
      startsAt: when,
      price,
      reminderOffsets: reminderOffsets ?? [],
      creatorId: req.user.userId,
    });
    cache.del("events:all");
    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllEvents = async function (
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const key = "events:all";
    const cached = cache.get(key);
    if (cached) {
      return res.status(200).json({
        success: true,
        message: "Here are all the events",
        data: cached,
        cached: true,
      });
    }
    const events = await Event.find().sort({ startsAt: 1 });
    cache.set(key, events);
    return res.status(200).json({
      success: true,
      message: "Here are all the events",
      cached: false,
      data: events,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyEvents = async function (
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
    const myEvents = await Event.find({ creatorId: req.user.userId }).sort({
      startsAt: 1,
    });
    return res.status(200).json({
      success: true,
      message: "Here are your events",
      data: myEvents,
    });
  } catch (error) {
    next(error);
  }
};

export const getEvent = async function (
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Event Not Found",
      });
    }
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event Not Found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Here is the event",
      data: event,
    });
  } catch (error) {
    return next(error);
  }
};
