import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/token";

export const protect = async function (
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Not authorized",
      });
    }

    const token = authHeader.split(" ")[1];
    const payload = verifyToken(token);
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: "Not authorized",
      });
    }

    req.user = payload;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const restrictTo = (...roles: ("creator" | "eventee")[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
      });
    }
    return next();
  };
};
