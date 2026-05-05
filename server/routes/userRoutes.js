const express = require("express");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role age streak createdAt updatedAt"
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

router.put("/me", authMiddleware, async (req, res, next) => {
  try {
    const { age, streak } = req.body || {};
    const updates = {};

    if (age !== undefined) {
      const parsedAge = Number(age);
      if (!Number.isFinite(parsedAge) || parsedAge < 0 || parsedAge > 120) {
        return res.status(400).json({ message: "Invalid age" });
      }
      updates.age = Math.round(parsedAge);
    }

    if (streak !== undefined) {
      const parsedStreak = Number(streak);
      if (!Number.isFinite(parsedStreak) || parsedStreak < 0) {
        return res.status(400).json({ message: "Invalid streak" });
      }
      updates.streak = Math.round(parsedStreak);
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
    }).select("name email role age streak createdAt updatedAt");

    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
