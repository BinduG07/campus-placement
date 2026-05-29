const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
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

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    usn: {
      type: String,
      default: "",
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["student", "company", "admin"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved"],
      default: "pending",
    },
    year: {
      type: String,
      default: "",
      trim: true,
    },
    department: {
      type: String,
      default: "",
    },
    cgpa: {
      type: Number,
      default: 0,
    },
    skills: {
      type: [String],
      default: [],
    },
    resumeURL: {
      type: String,
      default: "",
    },
    companyName: {
      type: String,
      default: "",
    },
    companyDescription: {
      type: String,
      default: "",
    },
    designation: {
      type: String,
      default: "",
    },
    applications: {
      type: [applicationSchema],
      default: [],
    },
    pendingProfileUpdate: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    pendingProfileUpdateRequestedAt: {
      type: Date,
      default: null,
    },
    profileUpdateRejectionReason: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
