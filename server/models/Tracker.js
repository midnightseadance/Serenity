const mongoose = require("mongoose");

const trackerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ["numeric", "streak"],
      default: "numeric",
    },
    unit: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },
    goal: {
      type: Number,
      min: 0,
      default: 0,
    },
    icon: {
      type: String,
      trim: true,
      default: "fas fa-chart-line",
    },
    color: {
      type: String,
      trim: true,
      default: "#4a6fa5",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Tracker", trackerSchema);
