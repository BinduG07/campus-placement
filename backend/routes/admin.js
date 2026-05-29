const router = require("express").Router();
const path = require("path");
const fs = require("fs");
const User = require("../models/users");
const Job = require("../models/job");
const { auth, authorize } = require("../middleware/auth");

router.use(auth, authorize("admin"));

const uploadsDirectory = path.join(__dirname, "..", "uploads");

const resumeFileExists = (resumeURL) => {
  if (!resumeURL) {
    return false;
  }

  return fs.existsSync(path.join(uploadsDirectory, path.basename(resumeURL)));
};

const serializePendingProfileUpdate = (profileUpdate) => {
  if (!profileUpdate) {
    return null;
  }

  const update = { ...profileUpdate };
  if (update.resumeURL && !resumeFileExists(update.resumeURL)) {
    delete update.resumeURL;
  }

  return update;
};

const serializeUser = (user) => ({
  id: user._id,
  usn: user.usn,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
  year: user.year,
  department: user.department,
  cgpa: user.cgpa,
  skills: user.skills,
  resumeURL: resumeFileExists(user.resumeURL) ? user.resumeURL : "",
  companyName: user.companyName,
  companyDescription: user.companyDescription,
  designation: user.designation,
  pendingProfileUpdate: serializePendingProfileUpdate(user.pendingProfileUpdate),
  pendingProfileUpdateRequestedAt: user.pendingProfileUpdateRequestedAt,
  profileUpdateRejectionReason: user.profileUpdateRejectionReason,
});

const getApprovalStatus = (job) => {
  if (job.approvalStatus === "approved" || job.approvalStatus === "rejected") {
    return job.approvalStatus;
  }

  return job.active ? "approved" : "pending";
};

const getApplicationDeadline = (job) =>
  job.applicationDeadline ||
  job.deadline ||
  job.lastDate ||
  job.get?.("deadline") ||
  job.get?.("lastDate") ||
  null;

const serializeJob = (job) => ({
  _id: job._id,
  title: job.title,
  description: job.description,
  location: job.location,
  packageOffered: job.packageOffered,
  companyName: job.companyName,
  minCGPA: job.minCGPA,
  eligibleBranches: job.eligibleBranches,
  requiredSkills: job.requiredSkills,
  applicationDeadline: getApplicationDeadline(job),
  active: job.active,
  approvalStatus: getApprovalStatus(job),
  rejectionReason: job.rejectionReason,
  createdAt: job.createdAt,
  applicants: job.applicants,
});

router.get("/dashboard", async (req, res) => {
  try {
    const [students, companies] = await Promise.all([
      User.find({ role: "student" }).select("-password"),
      User.find({ role: "company" }).select("-password"),
    ]);
    const jobs = await Job.find()
      .sort({ createdAt: -1 })
      .populate("applicants.student", "name email department cgpa skills");

    const pendingUsers = [...students, ...companies].filter(
      (user) => user.status === "pending",
    );
    const pendingProfileUpdates = [...students, ...companies].filter(
      (user) => Boolean(user.pendingProfileUpdate),
    );

    const studentsByDepartment = students.reduce((accumulator, student) => {
      const department = student.department || "Unspecified";

      if (!accumulator[department]) {
        accumulator[department] = [];
      }

      accumulator[department].push({
        id: String(student._id),
        usn: student.usn || "",
        name: student.name,
        email: student.email,
        year: student.year || "",
        department,
        cgpa: student.cgpa || 0,
        status: student.status,
      });

      return accumulator;
    }, {});

    const selectedStudentIds = new Set();
    jobs.forEach((job) => {
      job.applicants.forEach((applicant) => {
        if (applicant.status === "selected") {
          selectedStudentIds.add(String(applicant.student?._id || applicant.student));
        }
      });
    });

    const departmentAnalytics = Object.entries(studentsByDepartment).map(
      ([department, departmentStudents]) => {
        const placedStudents = departmentStudents.filter((student) =>
          selectedStudentIds.has(String(student.id)),
        ).length;

        return {
          department,
          totalStudents: departmentStudents.length,
          placedStudents,
          placementPercentage:
            departmentStudents.length === 0
              ? 0
              : Math.round((placedStudents / departmentStudents.length) * 100),
        };
      },
    );

    const companyHiringCounts = jobs.reduce((accumulator, job) => {
      const selectedCount = job.applicants.filter(
        (applicant) => applicant.status === "selected",
      ).length;

      if (!accumulator[job.companyName]) {
        accumulator[job.companyName] = 0;
      }

      accumulator[job.companyName] += selectedCount;
      return accumulator;
    }, {});

    res.json({
      pendingUsers: pendingUsers.map(serializeUser),
      pendingProfileUpdates: pendingProfileUpdates.map(serializeUser),
      pendingJobs: jobs
        .filter((job) => getApprovalStatus(job) === "pending")
        .map(serializeJob),
      allJobs: jobs.map(serializeJob),
      allUsers: [...students, ...companies].map(serializeUser),
      companies: companies.map(serializeUser),
      studentsByDepartment,
      metrics: {
        totalStudents: students.length,
        approvedStudents: students.filter((student) => student.status === "approved").length,
        placedStudents: selectedStudentIds.size,
        totalCompanies: companies.length,
        approvedCompanies: companies.filter((company) => company.status === "approved").length,
        totalJobs: jobs.length,
        approvedJobs: jobs.filter(
          (job) => getApprovalStatus(job) === "approved",
        ).length,
        pendingJobs: jobs.filter((job) => getApprovalStatus(job) === "pending").length,
        pendingApprovals: pendingUsers.length + pendingProfileUpdates.length,
        totalApplications: jobs.reduce((sum, job) => sum + job.applicants.length, 0),
      },
      departmentAnalytics,
      companyHiringCounts,
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch dashboard analytics" });
  }
});

router.patch("/jobs/:id/approve", async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (!getApplicationDeadline(job)) {
      return res.status(400).json({ message: "Set application deadline before approval" });
    }

    job.approvalStatus = "approved";
    job.active = true;
    job.rejectionReason = "";
    await job.save();

    res.json({ message: "Job approved successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to approve job" });
  }
});

router.patch("/jobs/:id/reject", async (req, res) => {
  try {
    const { reason = "" } = req.body;
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    job.approvalStatus = "rejected";
    job.active = false;
    job.rejectionReason = String(reason).trim();
    await job.save();

    res.json({ message: "Job rejected" });
  } catch (error) {
    res.status(500).json({ message: "Unable to reject job" });
  }
});

router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users.map(serializeUser));
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch users" });
  }
});

router.patch("/users/:id/approve", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.status = "approved";
    await user.save();

    res.json({ message: "User approved successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to approve user" });
  }
});

router.patch("/users/:id/profile-update/approve", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.pendingProfileUpdate) {
      return res.status(400).json({ message: "No pending profile update found" });
    }

    Object.assign(user, user.pendingProfileUpdate);
    user.pendingProfileUpdate = null;
    user.pendingProfileUpdateRequestedAt = null;
    user.profileUpdateRejectionReason = "";
    await user.save();

    res.json({ message: "Profile update approved successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to approve profile update" });
  }
});

router.patch("/users/:id/profile-update/reject", async (req, res) => {
  try {
    const { reason = "" } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.pendingProfileUpdate) {
      return res.status(400).json({ message: "No pending profile update found" });
    }

    user.pendingProfileUpdate = null;
    user.pendingProfileUpdateRequestedAt = null;
    user.profileUpdateRejectionReason = String(reason).trim();
    await user.save();

    res.json({ message: "Profile update rejected" });
  } catch (error) {
    res.status(500).json({ message: "Unable to reject profile update" });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "company") {
      await Job.deleteMany({ company: user._id });
    } else if (user.role === "student") {
      await Job.updateMany(
        {},
        {
          $pull: {
            applicants: { student: user._id },
          },
        },
      );
    }

    res.json({ message: "User removed successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to remove user" });
  }
});

module.exports = router;
