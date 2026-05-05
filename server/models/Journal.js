const mongoose = require("mongoose");

const journalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    content: {
      type: String,
      trim: true,
      maxlength: 20000,
      default: "",
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    mood: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },
    tags: {
      type: [String],
      default: [],
    },
    isPrivate: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Journal", journalSchema);
