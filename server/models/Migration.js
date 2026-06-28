const mongoose = require("mongoose");

const LogSchema = new mongoose.Schema({
  message: { type: String, required: true },
  type:    { type: String, enum: ["info", "success", "error"], default: "info" },
  time:    { type: Date, default: Date.now }
}, { _id: false });

const MigrationSchema = new mongoose.Schema({
  credentialsId: { type: mongoose.Schema.Types.ObjectId, ref: "Credentials" },
  status: {
    type:    String,
    enum:    ["pending", "running", "completed", "failed"],
    default: "pending"
  },
  selected: {
    products:    { type: Boolean, default: false },
    customers:   { type: Boolean, default: false },
    orders:      { type: Boolean, default: false },
    collections: { type: Boolean, default: false },
  },
  progress: {
    products:    { total: { type: Number, default: 0 }, done: { type: Number, default: 0 } },
    customers:   { total: { type: Number, default: 0 }, done: { type: Number, default: 0 } },
    orders:      { total: { type: Number, default: 0 }, done: { type: Number, default: 0 } },
    collections: { total: { type: Number, default: 0 }, done: { type: Number, default: 0 } },
  },
  logs:        { type: [LogSchema], default: [] },  // ← fixed
  startedAt:   { type: Date },
  completedAt: { type: Date },
  createdAt:   { type: Date, default: Date.now }
});

module.exports = mongoose.model("Migration", MigrationSchema);