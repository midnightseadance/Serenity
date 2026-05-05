const express = require("express");
const Journal = require("../models/Journal");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Create journal entry
router.post("/", authMiddleware, async (req, res, next) => {
  try {
    const { title, content, mood, tags, isPrivate, data } = req.body || {};
    const hasContent = content !== undefined && content !== null && content !== "";
    const hasData = data !== undefined && data !== null;

    if (!hasContent && !hasData) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    if (hasContent && typeof content !== "string") {
      return res.status(400).json({ message: "Invalid content" });
    }
    if (hasData && typeof data !== "object") {
      return res.status(400).json({ message: "Invalid data" });
    }

    const entry = await Journal.create({
      user: req.user.id,
      title: title ? String(title).trim() : "",
      content: hasContent ? String(content).trim() : "",
      mood: mood ? String(mood).trim() : "",
      tags: Array.isArray(tags) ? tags : [],
      isPrivate: isPrivate !== undefined ? Boolean(isPrivate) : true,
      data: hasData ? data : null,
    });

    return res.status(201).json(entry);
  } catch (error) {
    return next(error);
  }
});

// Get all journal entries for current user
router.get("/", authMiddleware, async (req, res, next) => {
  try {
    const items = await Journal.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(200);
    return res.json(items);
  } catch (error) {
    return next(error);
  }
});

// Get single journal entry
router.get("/:id", authMiddleware, async (req, res, next) => {
  try {
    const item = await Journal.findOne({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!item) {
      return res.status(404).json({ message: "Not found" });
    }
    return res.json(item);
  } catch (error) {
    return next(error);
  }
});

// Update journal entry
router.put("/:id", authMiddleware, async (req, res, next) => {
  try {
    const { title, content, mood, tags, isPrivate, data } = req.body || {};
    const updates = {};

    if (title !== undefined) updates.title = String(title).trim();
    if (content !== undefined) {
      if (typeof content !== "string") {
        return res.status(400).json({ message: "Invalid content" });
      }
      updates.content = String(content).trim();
    }
    if (data !== undefined) {
      if (typeof data !== "object") {
        return res.status(400).json({ message: "Invalid data" });
      }
      updates.data = data;
    }
    if (mood !== undefined) updates.mood = String(mood).trim();
    if (tags !== undefined) updates.tags = Array.isArray(tags) ? tags : [];
    if (isPrivate !== undefined) updates.isPrivate = Boolean(isPrivate);

    const item = await Journal.findOneAndUpdate(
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

// Delete journal entry
router.delete("/:id", authMiddleware, async (req, res, next) => {
  try {
    const item = await Journal.findOneAndDelete({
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
