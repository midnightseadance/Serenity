const mongoose = require("mongoose");

const trackerEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tracker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tracker",
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      index: true,
    },
    value: {
      type: Number,
      required: true,
      default: 0,
    },
    loggedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

trackerEntrySchema.index({ user: 1, tracker: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model("TrackerEntry", trackerEntrySchema);
