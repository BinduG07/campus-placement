const mongoose = require("mongoose");

const applicantSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["applied", "shortlisted", "selected", "rejected"],
      default: "applied",
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    interview: {
      scheduledAt: {
        type: Date,
        default: null,
      },
      mode: {
        type: String,
        default: "",
      },
      venue: {
        type: String,
        default: "",
      },
      notes: {
        type: String,
        default: "",
      },
    },
    rejectionReason: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
    packageOffered: {
      type: String,
      default: "",
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    minCGPA: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    eligibleBranches: {
      type: [String],
      default: [],
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    applicationDeadline: {
      type: Date,
      default: null,
    },
    applicants: {
      type: [applicantSchema],
      default: [],
    },
    active: {
      type: Boolean,
      default: true,
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Job", jobSchema);
