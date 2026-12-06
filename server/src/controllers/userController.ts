import { NextFunction, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Activity from "../models/Activity.js";

const generateToken = (id: string) => {
  return jwt.sign({ id }, process.env.JWT_SECRET as string, {
    expiresIn: "30d",
  });
};

export const asyncHandler =
  (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export const createGuest = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, token, level, dob } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409).json({ success: false, message: "User already exists with this email" });
    return;
  }

  const hashedToken = await bcrypt.hash(token, 10);

  const user = await User.create({
    name,
    email,
    dob,
    token: hashedToken,
    role: "user",
    level,
  });

  if (user) {
    await Activity.create({
      action: "USER_JOINED",
      message: `New user: ${user.name} has joined the engine`,
      status: "SUCCESS",
    });

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        dob: user.dob,
        role: user.role,
        token: token,
      },
      token: generateToken(user._id.toString()),
    });
  }
});

export const createUsers = asyncHandler(async (req: Request, res: Response) => {
  const { name, role, level, email, password, dob } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    dob,
    role,
    level,
    email,
    password: hashedPassword,
  });

  if (user) {
    await Activity.create({
      action: "USER_JOINED",
      message: `New user: ${user.name} has joined the engine`,
      status: "SUCCESS",
    });

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        dob: user.dob,
        role: user.role,
        email: user.email,
      },
      token: generateToken(user._id.toString()),
    });
  }
});

export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, token } = req.body;

  if (!email || !token) {
    res.status(400);
    throw new Error("Please provide both email and login code");
  }

  const user = await User.findOne({ email });

  const storedHashedToken = user?.token;

  if (user && typeof storedHashedToken === "string") {
    const normalizedToken = String(token).trim().toUpperCase();
    const isMatch = await bcrypt.compare(normalizedToken, storedHashedToken);

    if (isMatch) {
      await Activity.create({
        action: "USER_LOGGED_IN",
        message: `User: ${user.name} logged in`,
        status: "SUCCESS",
      });

      return res.json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          level: user.level,
          role: user.role,
        },
        token: generateToken(user._id.toString()),
      });
    }
  }

  res.status(401);
  throw new Error("Invalid email or login code");
});

export const loginAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Please provide both email and password");
  }

  const user = await User.findOne({ email });

  const storedHashedPassword = user?.password;

  if (user && typeof storedHashedPassword === "string") {
    const isMatch = await bcrypt.compare(password, storedHashedPassword);

    if (isMatch) {
      await Activity.create({
        action: "USER_LOGGED_IN",
        message: `User: ${user.name} authenticated via Admin Console`,
        status: "SUCCESS",
      });

      return res.json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          level: user.level,
          role: user.role,
          email: user.email,
        },
        token: generateToken(user._id.toString()),
      });
    }
  }

  res.status(401);
  throw new Error("Invalid email or password");
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const requester = (req as any).user;
  const targetId = req.params.id;

  if (!requester || (requester._id.toString() !== targetId && requester.role !== "admin" && requester.role !== "s-admin")) {
    res.status(403);
    throw new Error("Not authorized to update this user");
  }

  const allowed = ["name", "dob", "level", "email"];
  const updates: Record<string, any> = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const user = await User.findByIdAndUpdate(targetId, updates, {
    new: true,
  }).select("-password -token");

  if (user) {
    await Activity.create({
      action: "USER_LEVEL_ASSIGNED",
      message: `Assign level for user ${user.name} to ${user.level}`,
      status: "SUCCESS",
    });
  }
  res.json({ success: true, data: user });
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.role = "admin";
  user.expireAt = null as any;
  await user.save();

  await Activity.create({
    action: "USER_ROLE_UPDATED",
    message: `Update role for user ${user.name} to ${user.role}`,
    status: "SUCCESS",
  });

  res.json({ success: true, data: user });
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const requester = (req as any).user;
  const targetId = req.params.id;

  if (!requester || (requester._id.toString() !== targetId && requester.role !== "admin" && requester.role !== "s-admin")) {
    res.status(403);
    throw new Error("Not authorized to view this user");
  }

  const user = await User.findById(targetId).select("-password -token");
  res.json({ success: true, data: user });
});

export const getAllUsers = asyncHandler(async (req: Request, res: Response) => {
  const users = await User.find().sort("-createdAt");
  res.json({ success: true, data: users });
});

export const clearUsers = asyncHandler(async (req: Request, res: Response) => {
  const requester = (req as any).user;
  const targetId = req.params.id;

  if (!requester || (requester._id.toString() !== targetId && requester.role !== "admin" && requester.role !== "s-admin")) {
    res.status(403);
    throw new Error("Not authorized to delete this user");
  }

  await User.findByIdAndDelete(targetId);
  res.json({ success: true, message: "User data is cleared" });
});

export const updateName = asyncHandler(async (req: Request, res: Response) => {
  const requester = (req as any).user;
  const targetId = req.params.id;

  if (!requester || (requester._id.toString() !== targetId && requester.role !== "admin" && requester.role !== "s-admin")) {
    res.status(403);
    throw new Error("Not authorized to update this user");
  }

  const user = await User.findByIdAndUpdate(
    targetId,
    { name: req.body.name },
    { new: true },
  ).select("-password -token");
  res.json({ success: true, data: user, message: "Name updated." });
});
