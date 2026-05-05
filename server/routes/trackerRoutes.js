const express = require("express");
const Tracker = require("../models/Tracker");
const TrackerEntry = require("../models/TrackerEntry");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const formatDateKey = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

router.get("/", authMiddleware, async (req, res, next) => {
  try {
    const trackers = await Tracker.find({ user: req.user.id }).sort({
      createdAt: 1,
    });
    return res.json(trackers);
  } catch (error) {
    return next(error);
  }
});

router.post("/", authMiddleware, async (req, res, next) => {
  try {
    const { name, type, unit, goal, icon, color } = req.body || {};
    if (!name) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const tracker = await Tracker.create({
      user: req.user.id,
      name: String(name).trim(),
      type: type === "streak" ? "streak" : "numeric",
      unit: unit ? String(unit).trim() : "",
      goal: goal !== undefined ? Number(goal) : 0,
      icon: icon ? String(icon).trim() : "fas fa-chart-line",
      color: color ? String(color).trim() : "#4a6fa5",
    });
    return res.status(201).json(tracker);
  } catch (error) {
    return next(error);
  }
});

router.put("/:id", authMiddleware, async (req, res, next) => {
  try {
    const { name, type, unit, goal, icon, color } = req.body || {};
    const updates = {};

    if (name !== undefined) updates.name = String(name).trim();
    if (type !== undefined) updates.type = type === "streak" ? "streak" : "numeric";
    if (unit !== undefined) updates.unit = String(unit).trim();
    if (goal !== undefined) updates.goal = Number(goal);
    if (icon !== undefined) updates.icon = String(icon).trim();
    if (color !== undefined) updates.color = String(color).trim();

    const tracker = await Tracker.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updates,
      { new: true }
    );

    if (!tracker) {
      return res.status(404).json({ message: "Not found" });
    }

    return res.json(tracker);
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", authMiddleware, async (req, res, next) => {
  try {
    const tracker = await Tracker.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!tracker) {
      return res.status(404).json({ message: "Not found" });
    }

    await TrackerEntry.deleteMany({ user: req.user.id, tracker: tracker._id });

    return res.json({ message: "Deleted" });
  } catch (error) {
    return next(error);
  }
});

router.get("/entries", authMiddleware, async (req, res, next) => {
  try {
    const { trackerId, from, to } = req.query || {};
    const query = { user: req.user.id };

    if (trackerId) {
      query.tracker = trackerId;
    }

    if (from || to) {
      query.loggedAt = {};
      if (from) query.loggedAt.$gte = new Date(from);
      if (to) query.loggedAt.$lte = new Date(to);
    }

    const entries = await TrackerEntry.find(query).sort({ loggedAt: -1 });
    return res.json(entries);
  } catch (error) {
    return next(error);
  }
});

router.post("/entries", authMiddleware, async (req, res, next) => {
  try {
    const { trackerId, value, loggedAt, dateKey } = req.body || {};
    if (!trackerId) {
      return res.status(400).json({ message: "Missing trackerId" });
    }

    const resolvedDateKey = dateKey || formatDateKey(loggedAt || new Date());
    const resolvedLoggedAt = loggedAt ? new Date(loggedAt) : new Date();

    const entry = await TrackerEntry.findOneAndUpdate(
      { user: req.user.id, tracker: trackerId, dateKey: resolvedDateKey },
      {
        user: req.user.id,
        tracker: trackerId,
        dateKey: resolvedDateKey,
        value: Number(value) || 0,
        loggedAt: resolvedLoggedAt,
      },
      { new: true, upsert: true }
    );

    return res.json(entry);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
