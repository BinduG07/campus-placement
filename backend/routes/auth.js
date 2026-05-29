const router = require("express").Router();
const User = require("../models/users");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { auth } = require("../middleware/auth");

const uploadsDirectory = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDirectory)) {
  fs.mkdirSync(uploadsDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadsDirectory);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || "") || ".pdf";
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      return callback(new Error("Only PDF resumes are allowed"));
    }

    callback(null, true);
  },
});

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

const buildUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  usn: user.usn,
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

const normalizeCsvField = (value) =>
  Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : String(value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

// Register
router.post("/register", upload.single("resume"), async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      usn = "",
      year = "",
      department = "",
      cgpa = 0,
      skills = [],
      resumeURL = "",
      companyName = "",
      companyDescription = "",
      designation = "",
    } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!["student", "company", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role selected" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const uploadedResumeURL = req.file ? `/uploads/${req.file.filename}` : resumeURL;

    const user = new User({
      name,
      email,
      usn,
      password: hashedPassword,
      role,
      year,
      department,
      cgpa: Number(cgpa) || 0,
      skills: normalizeCsvField(skills),
      resumeURL: uploadedResumeURL,
      companyName,
      companyDescription,
      designation,
      status: role === "admin" ? "approved" : "pending",
    });

    await user.save();

    res.status(201).json({
      message:
        user.status === "approved"
          ? "Account created successfully"
          : "Registration submitted for admin approval",
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to register user" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Wrong password" });
    }

    if (user.status !== "approved") {
      return res
        .status(403)
        .json({ message: "Account pending admin approval" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "7d" },
    );

    res.json({
      token,
      user: buildUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to log in" });
  }
});

router.get("/me", auth, async (req, res) => {
  res.json({ user: buildUserResponse(req.user) });
});

router.get("/companies", auth, async (req, res) => {
  try {
    const companies = await User.find({
      role: "company",
      status: "approved",
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      companies: companies.map(buildUserResponse),
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch companies" });
  }
});

router.put("/profile", auth, upload.single("resume"), async (req, res) => {
  try {
    const allowedUpdates = [
      "name",
      "usn",
      "year",
      "department",
      "cgpa",
      "companyName",
      "companyDescription",
      "designation",
    ];

    const updates = {};

    allowedUpdates.forEach((field) => {
      if (field in req.body) {
        updates[field] = req.body[field];
      }
    });

    if ("skills" in req.body) {
      updates.skills = normalizeCsvField(req.body.skills);
    }

    if ("cgpa" in req.body) {
      updates.cgpa = Number(req.body.cgpa) || 0;
    }

    if (req.user.role === "student" && req.file) {
      updates.resumeURL = `/uploads/${req.file.filename}`;
    } else if (req.user.role === "student" && "resumeURL" in req.body) {
      updates.resumeURL = req.body.resumeURL;
    }

    if (req.user.role === "admin") {
      Object.assign(req.user, updates);
      await req.user.save();

      return res.json({
        message: "Profile updated successfully",
        user: buildUserResponse(req.user),
      });
    }

    const hasProfileUpdates = Object.keys(updates).length > 0;

    if (hasProfileUpdates) {
      req.user.pendingProfileUpdate = updates;
      req.user.pendingProfileUpdateRequestedAt = new Date();
    }

    await req.user.save();

    res.json({
      message: "Profile update submitted for admin approval",
      user: buildUserResponse(req.user),
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to update profile" });
  }
});

router.put("/change-password", auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Current password and new password are required" });
    }

    if (String(newPassword).length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters long" });
    }

    const userWithPassword = await User.findById(req.user._id);
    const isMatch = await bcrypt.compare(currentPassword, userWithPassword.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    userWithPassword.password = await bcrypt.hash(newPassword, 10);
    await userWithPassword.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to update password" });
  }
});

module.exports = router;
