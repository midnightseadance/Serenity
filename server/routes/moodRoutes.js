const express = require("express");
const Mood = require("../models/Mood");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Create mood log
router.post("/", authMiddleware, async (req, res, next) => {
  try {
    const { mood, intensity, note, tags, loggedAt } = req.body || {};
    if (!mood || intensity === undefined) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    if (typeof mood !== "string") {
      return res.status(400).json({ message: "Invalid mood" });
    }
    if (intensity < 1 || intensity > 10) {
      return res.status(400).json({ message: "Intensity out of range" });
    }

    const entry = await Mood.create({
      user: req.user.id,
      mood: mood.trim(),
      intensity,
      note: note ? String(note).trim() : "",
      tags: Array.isArray(tags) ? tags : [],
      loggedAt: loggedAt ? new Date(loggedAt) : undefined,
    });

    return res.status(201).json(entry);
  } catch (error) {
    return next(error);
  }
});

// Get all moods for current user
router.get("/", authMiddleware, async (req, res, next) => {
  try {
    const items = await Mood.find({ user: req.user.id })
      .sort({ loggedAt: -1 })
      .limit(200);
    return res.json(items);
  } catch (error) {
    return next(error);
  }
});

// Get single mood
router.get("/:id", authMiddleware, async (req, res, next) => {
  try {
    const item = await Mood.findOne({ _id: req.params.id, user: req.user.id });
    if (!item) {
      return res.status(404).json({ message: "Not found" });
    }
    return res.json(item);
  } catch (error) {
    return next(error);
  }
});

// Update mood
router.put("/:id", authMiddleware, async (req, res, next) => {
  try {
    const { mood, intensity, note, tags, loggedAt } = req.body || {};

    if (intensity !== undefined && (intensity < 1 || intensity > 10)) {
      return res.status(400).json({ message: "Intensity out of range" });
    }
    if (mood !== undefined && typeof mood !== "string") {
      return res.status(400).json({ message: "Invalid mood" });
    }

    const updates = {};
    if (mood !== undefined) updates.mood = String(mood).trim();
    if (intensity !== undefined) updates.intensity = intensity;
    if (note !== undefined) updates.note = String(note).trim();
    if (tags !== undefined) updates.tags = Array.isArray(tags) ? tags : [];
    if (loggedAt !== undefined) updates.loggedAt = new Date(loggedAt);

    const item = await Mood.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updates,
      { new: true }
    );
    if (!item) {
      return res.status(404).json({ message: "Not found" });
    }
    return res.json(item);
  } catch (error) {
    return next(error);
  }
});

// Delete mood
router.delete("/:id", authMiddleware, async (req, res, next) => {
  try {
    const item = await Mood.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!item) {
      return res.status(404).json({ message: "Not found" });
    }
    return res.json({ message: "Deleted" });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
