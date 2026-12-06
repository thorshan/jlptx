import { Request, Response, NextFunction } from "express";
import Results from "../models/Results.js";
import Activity from "../models/Activity.js";
import User from "../models/User.js";

// Helper for catching async errors
export const asyncHandler =
  (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export const examResult = asyncHandler(async (req: Request, res: Response) => {
  const results = await Results.create(req.body);

  await User.findByIdAndUpdate(
    req.user?._id,
    { $push: { finishedExams: results._id } },
    { new: true },
  );

  await Activity.create({
    action: "RESULT_CREATED",
    message: `${req.user?.name} finished test [ID : ${results._id} ]`,
    status: "SUCCESS",
  });
  res.json({
    success: true,
    data: results,
  });
});

export const getResults = asyncHandler(async (req: Request, res: Response) => {
  const requester = (req as any).user;
  const { userId } = req.params;

  if (!userId || typeof userId !== "string") {
    res.status(400).json({
      success: false,
      message: "A valid User ID must be provided",
    });
    return;
  }

  if (!requester || (requester._id.toString() !== userId && requester.role !== "admin" && requester.role !== "s-admin")) {
    res.status(403).json({ success: false, message: "Not authorized" });
    return;
  }

  const results = await Results.find({ user: userId }).populate("user exam");

  res.json({
    success: true,
    data: results,
  });
});

export const getResultsById = asyncHandler(
  async (req: Request, res: Response) => {
    const requester = (req as any).user;
    const { id } = req.params;
    const results = await Results.findById(id).populate("user");
    if (!results)
      return res.json({
        success: false,
        message: "Result not found.",
      });

    const ownerId = (results as any).user?._id?.toString?.() || (results as any).user?.toString?.();
    if (!requester || (ownerId && requester._id.toString() !== ownerId && requester.role !== "admin" && requester.role !== "s-admin")) {
      res.status(403).json({ success: false, message: "Not authorized" });
      return;
    }

    res.json({
      success: true,
      data: results,
    });
  },
);

export const getAllResults = asyncHandler(
  async (req: Request, res: Response) => {
    const results = await Results.find()
      .populate("user exam")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: results,
    });
  },
);

export const getResultByUser = asyncHandler(
  async (req: Request, res: Response) => {
    const requester = (req as any).user;
    const { id } = req.params;

    if (!requester) {
      return res
        .status(401)
        .json({ success: false, message: "User not authenticated" });
    }

    if (id !== "true" && id !== requester._id.toString() && requester.role !== "admin" && requester.role !== "s-admin") {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const filter = { user: requester._id };

    const result = await Results.find(filter)
      .populate("user exam")
      .sort("-createdAt");

    res.json({
      success: true,
      data: result,
    });
  },
);
