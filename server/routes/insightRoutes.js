const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const Journal = require("../models/Journal");

const router = express.Router();

function safeString(value) {
  return typeof value === "string" ? value : "";
}

function toDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function scoreText(text) {
  const lower = safeString(text).toLowerCase();
  const lexicon = {
    positive: ["calm", "grateful", "happy", "better", "hopeful", "relaxed", "proud"],
    negative: ["sad", "anxious", "stress", "overwhelmed", "angry", "tired", "lonely"],
    events: ["exam", "deadline", "family", "friend", "class", "work", "project", "sleep"],
  };

  const counts = {
    positive: 0,
    negative: 0,
    events: {},
  };

  lexicon.positive.forEach((word) => {
    if (lower.includes(word)) counts.positive += 1;
  });
  lexicon.negative.forEach((word) => {
    if (lower.includes(word)) counts.negative += 1;
  });
  lexicon.events.forEach((word) => {
    if (lower.includes(word)) {
      counts.events[word] = (counts.events[word] || 0) + 1;
    }
  });

  return counts;
}

function extractWeeklyEntries(journals, startDate, endDate) {
  const entries = [];

  journals.forEach((journal) => {
    const rawData = journal.data && typeof journal.data === "object" ? journal.data : null;
    const pages = rawData && Array.isArray(rawData.pages) ? rawData.pages : null;

    if (pages && pages.length > 0) {
      pages.forEach((page) => {
        const ts = toDate(page.lastModified || journal.updatedAt || journal.createdAt);
        if (!ts || ts < startDate || ts > endDate) return;
        const text = safeString(page.content).trim();
        if (!text) return;
        entries.push({
          date: ts,
          text,
          journalName: safeString(rawData.name) || safeString(journal.title) || "Journal",
        });
      });
      return;
    }

    const ts = toDate(journal.updatedAt || journal.createdAt);
    const text = safeString(journal.content).trim();
    if (!ts || ts < startDate || ts > endDate || !text) return;
    entries.push({
      date: ts,
      text,
      journalName: safeString(journal.title) || "Journal",
    });
  });

  entries.sort((a, b) => a.date - b.date);
  return entries;
}

router.get("/weekly", authMiddleware, async (req, res, next) => {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);

    const journals = await Journal.find({ user: req.user.id }).select(
      "title content data createdAt updatedAt"
    );
    const entries = extractWeeklyEntries(journals, startDate, endDate);

    if (entries.length === 0) {
      return res.json({
        hasData: false,
        summary:
          "No journal entries were found in the last 7 days, so a weekly insight summary could not be generated.",
        trends: [],
        keyEvents: [],
      });
    }

    const mid = Math.floor(entries.length / 2) || 1;
    let earlyScore = 0;
    let lateScore = 0;
    const moodCounts = {};
    const eventCounts = {};

    entries.forEach((entry, index) => {
      const scores = scoreText(entry.text);
      const net = scores.positive - scores.negative;

      if (index < mid) earlyScore += net;
      else lateScore += net;

      if (scores.positive > 0) moodCounts.calm = (moodCounts.calm || 0) + scores.positive;
      if (scores.negative > 0) moodCounts.stress = (moodCounts.stress || 0) + scores.negative;

      Object.keys(scores.events).forEach((event) => {
        eventCounts[event] = (eventCounts[event] || 0) + scores.events[event];
      });


    });

    const trend =
      lateScore > earlyScore
        ? "improving"
        : lateScore < earlyScore
        ? "more difficult toward the end of the week"
        : "stable";

    const topMoods = Object.entries(moodCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([label]) => label);

    const topEvents = Object.entries(eventCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([label]) => label);

    const summaryParts = [
      `Based on ${entries.length} journal entr${entries.length === 1 ? "y" : "ies"} from the last 7 days, your week appears ${trend}.`,
    ];
    if (topMoods.length > 0) {
      summaryParts.push(`Most frequent emotional themes were ${topMoods.join(" and ")}.`);
    }
    if (topEvents.length > 0) {
      summaryParts.push(`Recurring contexts included ${topEvents.join(", ")}.`);
    }

    return res.json({
      hasData: true,
      summary: summaryParts.join(" "),
      trends: topMoods,
      keyEvents: topEvents,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;


