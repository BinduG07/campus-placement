const router = require("express").Router();
const Job = require("../models/job");
const User = require("../models/users");
const { auth, authorize } = require("../middleware/auth");

const getEligibilityDetails = (student, job) => {
  const normalizedSkills = (student.skills || []).map((skill) =>
    skill.toLowerCase(),
  );
  const requiredSkills = (job.requiredSkills || []).map((skill) =>
    skill.toLowerCase(),
  );
  const branches = job.eligibleBranches || [];

  const cgpaEligible = Number(student.cgpa || 0) >= Number(job.minCGPA || 0);
  const branchEligible =
    branches.length === 0 || branches.includes(student.department || "");
  const missingSkills = requiredSkills.filter(
    (skill) => !normalizedSkills.includes(skill),
  );
  const skillsEligible = missingSkills.length === 0;

  return {
    eligible: cgpaEligible && branchEligible && skillsEligible,
    reasons: {
      cgpaEligible,
      branchEligible,
      skillsEligible,
      missingSkills,
    },
  };
};

const getApprovalStatus = (job) => {
  if (job.approvalStatus === "approved" || job.approvalStatus === "rejected") {
    return job.approvalStatus;
  }

  return job.active ? "approved" : "pending";
};

const parseApplicationDeadline = (value) => {
  if (!value) {
    return null;
  }

  const valueAsString = String(value);
  const dateOnlyMatch = valueAsString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const deadline = dateOnlyMatch
    ? new Date(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3]),
        23,
        59,
        59,
        999,
      )
    : new Date(valueAsString);

  return Number.isNaN(deadline.getTime()) ? null : deadline;
};

const getApplicationDeadline = (job) =>
  job.applicationDeadline ||
  job.deadline ||
  job.lastDate ||
  job.get?.("deadline") ||
  job.get?.("lastDate") ||
  null;

const hasApplicationDeadlinePassed = (job) =>
  Boolean(getApplicationDeadline(job) && new Date() > new Date(getApplicationDeadline(job)));

const getDeadlineError = (deadline) => {
  if (!deadline) {
    return "Application deadline is required";
  }

  if (new Date() > deadline) {
    return "Application deadline must be today or later";
  }

  return "";
};

const isStudentPlaced = (student) =>
  Boolean(
    student.applications?.some((application) => application.status === "selected"),
  );

// Get all jobs with eligibility details when student is logged in.
router.get("/", auth, async (req, res) => {
  try {
    const filter =
      req.user.role === "company"
        ? { company: req.user._id }
        : {
            active: true,
            $or: [{ approvalStatus: "approved" }, { approvalStatus: { $exists: false } }],
          };
    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .populate("applicants.student", "name email department cgpa skills");

    const studentPlaced = req.user.role === "student" && isStudentPlaced(req.user);
    const jobsWithMeta = jobs.map((job) => {
      const baseJob = {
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
        deadlinePassed: hasApplicationDeadlinePassed(job),
        active: job.active,
        approvalStatus: getApprovalStatus(job),
        createdAt: job.createdAt,
        applicants: job.applicants,
      };

      if (req.user.role !== "student") {
        return baseJob;
      }

      return {
        ...baseJob,
        eligibility: getEligibilityDetails(req.user, job),
        placementLocked: studentPlaced,
        alreadyApplied: job.applicants.some(
          (entry) => String(entry.student?._id || entry.student) === String(req.user._id),
        ),
      };
    });

    res.json(jobsWithMeta);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch jobs" });
  }
});

// Company or admin creates a job.
router.post("/create", auth, authorize("company", "admin"), async (req, res) => {
  try {
    const applicationDeadline = parseApplicationDeadline(
      req.body.applicationDeadline || req.body.deadline || req.body.lastDate,
    );
    const deadlineError = getDeadlineError(applicationDeadline);
    if (deadlineError) {
      return res.status(400).json({ message: deadlineError });
    }

    const job = new Job({
      ...req.body,
      company: req.user._id,
      companyName: req.user.companyName || req.user.name,
      applicationDeadline,
      eligibleBranches: Array.isArray(req.body.eligibleBranches)
        ? req.body.eligibleBranches
        : String(req.body.eligibleBranches || "")
            .split(",")
            .map((branch) => branch.trim())
            .filter(Boolean),
      requiredSkills: Array.isArray(req.body.requiredSkills)
        ? req.body.requiredSkills
        : String(req.body.requiredSkills || "")
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
      approvalStatus: req.user.role === "admin" ? "approved" : "pending",
      active: req.user.role === "admin",
    });

    await job.save();
    res.status(201).json({
      message:
        req.user.role === "admin"
          ? "Job created successfully"
          : "Job submitted for admin approval",
      job,
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to create job" });
  }
});

router.patch("/:jobId/deadline", auth, authorize("company"), async (req, res) => {
  try {
    const applicationDeadline = parseApplicationDeadline(
      req.body.applicationDeadline || req.body.deadline || req.body.lastDate,
    );
    const deadlineError = getDeadlineError(applicationDeadline);

    if (deadlineError) {
      return res.status(400).json({ message: deadlineError });
    }

    const jobFilter =
      req.user.role === "company"
        ? { _id: req.params.jobId, company: req.user._id }
        : { _id: req.params.jobId };
    const job = await Job.findOne(jobFilter);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    job.applicationDeadline = applicationDeadline;
    await job.save();

    res.json({ message: "Application deadline updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to update application deadline" });
  }
});

// Student applies after backend eligibility validation.
router.post("/:jobId/apply", auth, authorize("student"), async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job || !job.active || getApprovalStatus(job) !== "approved") {
      return res.status(404).json({ message: "Job not found" });
    }

    if (!getApplicationDeadline(job)) {
      return res.status(400).json({ message: "Application deadline is not set" });
    }

    if (hasApplicationDeadlinePassed(job)) {
      return res.status(400).json({ message: "Application deadline has passed" });
    }

    if (isStudentPlaced(req.user)) {
      return res.status(400).json({
        message: "You are already selected by a company and cannot apply for more jobs",
      });
    }

    const existingApplication = job.applicants.find(
      (entry) => String(entry.student) === String(req.user._id),
    );

    if (existingApplication) {
      return res.status(409).json({ message: "Already applied to this job" });
    }

    const eligibility = getEligibilityDetails(req.user, job);
    if (!eligibility.eligible) {
      return res.status(400).json({
        message: "Not eligible for this job",
        eligibility,
      });
    }

    job.applicants.push({
      student: req.user._id,
      status: "applied",
    });

    req.user.applications.push({
      job: job._id,
      status: "applied",
    });

    await job.save();
    await req.user.save();

    res.json({ message: "Application submitted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to apply for job" });
  }
});

router.get("/student/applications", auth, authorize("student"), async (req, res) => {
  try {
    const student = await User.findById(req.user._id).populate({
      path: "applications.job",
      select: "title companyName location packageOffered applicationDeadline deadline lastDate",
    });

    const applications = student.applications.map((application) => {
      const applicationObject = application.toObject();

      if (application.job && typeof application.job.toObject === "function") {
        applicationObject.job = {
          ...application.job.toObject(),
          applicationDeadline: getApplicationDeadline(application.job),
        };
      }

      return applicationObject;
    });

    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch applications" });
  }
});

router.patch(
  "/:jobId/applicants/:studentId",
  auth,
  authorize("company", "admin"),
  async (req, res) => {
    try {
      const { status, reason = "" } = req.body;
      if (!["shortlisted", "selected", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid status update" });
      }

      const jobFilter =
        req.user.role === "company"
          ? { _id: req.params.jobId, company: req.user._id }
          : { _id: req.params.jobId };
      const job = await Job.findOne(jobFilter);

      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      const applicant = job.applicants.find(
        (entry) => String(entry.student) === req.params.studentId,
      );

      if (!applicant) {
        return res.status(404).json({ message: "Applicant not found" });
      }

      applicant.status = status;
      applicant.rejectionReason = status === "rejected" ? String(reason).trim() : "";

      const student = await User.findById(req.params.studentId);
      const application = student?.applications.find(
        (entry) => String(entry.job) === String(job._id),
      );

      if (application) {
        application.status = status;
        application.rejectionReason =
          status === "rejected" ? String(reason).trim() : "";
        await student.save();
      }

      await job.save();

      res.json({ message: "Applicant status updated" });
    } catch (error) {
      res.status(500).json({ message: "Unable to update applicant status" });
    }
  },
);

router.patch(
  "/:jobId/applicants/:studentId/interview",
  auth,
  authorize("company", "admin"),
  async (req, res) => {
    try {
      const { scheduledAt, mode = "", venue = "", notes = "" } = req.body;

      if (!scheduledAt) {
        return res.status(400).json({ message: "Interview date and time are required" });
      }

      const interviewDate = new Date(scheduledAt);
      if (Number.isNaN(interviewDate.getTime())) {
        return res.status(400).json({ message: "Invalid interview date and time" });
      }

      const jobFilter =
        req.user.role === "company"
          ? { _id: req.params.jobId, company: req.user._id }
          : { _id: req.params.jobId };
      const job = await Job.findOne(jobFilter);

      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      const applicant = job.applicants.find(
        (entry) => String(entry.student) === req.params.studentId,
      );

      if (!applicant) {
        return res.status(404).json({ message: "Applicant not found" });
      }

      applicant.status = "shortlisted";
      applicant.interview = {
        scheduledAt: interviewDate,
        mode,
        venue,
        notes,
      };

      const student = await User.findById(req.params.studentId);
      const application = student?.applications.find(
        (entry) => String(entry.job) === String(job._id),
      );

      if (application) {
        application.status = "shortlisted";
        application.interview = applicant.interview;
        await student.save();
      }

      await job.save();

      res.json({ message: "Interview scheduled successfully" });
    } catch (error) {
      res.status(500).json({ message: "Unable to schedule interview" });
    }
  },
);

module.exports = router;
