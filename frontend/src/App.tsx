import { FormEvent, useEffect, useState } from "react";
import axios from "axios";
import AuthScreen from "./AuthScreen";
import StudentDashboard from "./StudentDashboard";
import CompanyDashboard from "./CompanyDashboard";
import AdminDashboard from "./AdminDashboard";
import {
  Analytics,
  AuthForm,
  AuthMode,
  InterviewForm,
  Job,
  JobForm,
  PasswordForm,
  StudentApplication,
  User,
} from "./types";
import "./App.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";
const API_ROOT = API_URL.replace(/\/api$/, "");
const TOKEN_KEY = "placement-token";
const yearOptions = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const departmentOptions = ["CSE", "ISE", "ECE", "EEE", "MECH", "CIVIL"];

const emptyAuthForm: AuthForm = {
  usn: "",
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "student",
  year: yearOptions[0],
  department: departmentOptions[0],
  cgpa: "",
  skills: "",
  companyName: "",
  companyDescription: "",
  designation: "",
};

const emptyJobForm: JobForm = {
  title: "",
  description: "",
  location: "",
  packageOffered: "",
  minCGPA: "",
  eligibleBranches: "",
  requiredSkills: "",
  applicationDeadline: "",
};

const emptyAnalytics: Analytics = {
  pendingUsers: [],
  pendingProfileUpdates: [],
  pendingJobs: [],
  allJobs: [],
  allUsers: [],
  companies: [],
  metrics: {
    totalStudents: 0,
    approvedStudents: 0,
    placedStudents: 0,
    totalCompanies: 0,
    approvedCompanies: 0,
    totalJobs: 0,
    approvedJobs: 0,
    pendingJobs: 0,
    pendingApprovals: 0,
    totalApplications: 0,
  },
  departmentAnalytics: [],
  companyHiringCounts: {},
  studentsByDepartment: {},
};

const emptyPasswordForm: PasswordForm = {
  currentPassword: "",
  newPassword: "",
};

const api = axios.create({
  baseURL: API_URL,
});

const parseError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.message;
  }

  return "Something went wrong";
};

const toProfileForm = (user: User): AuthForm => ({
  usn: user.usn || "",
  name: user.name || "",
  email: user.email || "",
  password: "",
  confirmPassword: "",
  role: user.role,
  year: user.year || yearOptions[0],
  department: user.department || departmentOptions[0],
  cgpa: String(user.cgpa ?? ""),
  skills: (user.skills || []).join(", "),
  companyName: user.companyName || "",
  companyDescription: user.companyDescription || "",
  designation: user.designation || "",
});

const getUploadedFileName = (url: string) =>
  url.split("/").filter(Boolean).pop() || url;

function App() {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem(TOKEN_KEY) || "",
  );
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authForm, setAuthForm] = useState<AuthForm>(emptyAuthForm);
  const [profileForm, setProfileForm] = useState<AuthForm>(emptyAuthForm);
  const [jobForm, setJobForm] = useState<JobForm>(emptyJobForm);
  const [passwordForm, setPasswordForm] =
    useState<PasswordForm>(emptyPasswordForm);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<StudentApplication[]>([]);
  const [companies, setCompanies] = useState<User[]>([]);
  const [analytics, setAnalytics] = useState<Analytics>(emptyAnalytics);
  const [authResumeFile, setAuthResumeFile] = useState<File | null>(null);
  const [profileResumeFile, setProfileResumeFile] = useState<File | null>(null);
  const [selectedResumePreviewURL, setSelectedResumePreviewURL] = useState("");
  const [resumeMarkedForDeletion, setResumeMarkedForDeletion] = useState(false);
  const [resumeInputKey, setResumeInputKey] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isBooting, setIsBooting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const approvedResumeURL = user?.resumeURL || "";
  const pendingResumeURL = user?.pendingProfileUpdate?.resumeURL || "";
  const resumeDisplayName = profileResumeFile
    ? profileResumeFile.name
    : resumeMarkedForDeletion
      ? "No file chosen"
      : pendingResumeURL
        ? `${getUploadedFileName(pendingResumeURL)} (pending approval)`
        : approvedResumeURL
          ? getUploadedFileName(approvedResumeURL)
          : "No file chosen";
  const resumeLinkURL = profileResumeFile
    ? selectedResumePreviewURL
    : resumeMarkedForDeletion
      ? ""
      : pendingResumeURL
        ? `${API_ROOT}${pendingResumeURL}`
        : approvedResumeURL
          ? `${API_ROOT}${approvedResumeURL}`
          : "";
  const hasResumeToDelete = Boolean(
    profileResumeFile ||
    (!resumeMarkedForDeletion && (approvedResumeURL || pendingResumeURL)),
  );

  useEffect(() => {
    if (!profileResumeFile) {
      setSelectedResumePreviewURL("");
      return;
    }

    const previewURL = URL.createObjectURL(profileResumeFile);
    setSelectedResumePreviewURL(previewURL);

    return () => {
      URL.revokeObjectURL(previewURL);
    };
  }, [profileResumeFile]);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      localStorage.setItem(TOKEN_KEY, token);
      return;
    }

    delete api.defaults.headers.common.Authorization;
    localStorage.removeItem(TOKEN_KEY);
  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }

    const bootstrap = async () => {
      setIsBooting(true);
      setError("");

      try {
        const { data } = await api.get<{ user: User }>("/auth/me");
        setUser(data.user);
        setProfileForm(toProfileForm(data.user));
      } catch (bootstrapError) {
        setToken("");
        setUser(null);
        setError(parseError(bootstrapError));
      } finally {
        setIsBooting(false);
      }
    };

    void bootstrap();
  }, [token]);

  useEffect(() => {
    if (!user) {
      setJobs([]);
      setApplications([]);
      setCompanies([]);
      setAnalytics(emptyAnalytics);
      return;
    }

    const loadDashboard = async () => {
      setIsBooting(true);
      setError("");

      try {
        const jobsRequest =
          user.role === "admin"
            ? Promise.resolve({ data: [] as Job[] })
            : api.get<Job[]>("/jobs");
        const extraRequest =
          user.role === "student"
            ? api.get<StudentApplication[]>("/jobs/student/applications")
            : user.role === "admin"
              ? api.get<Analytics>("/admin/dashboard")
              : Promise.resolve(null);
        const companiesRequest =
          user.role === "admin"
            ? api.get<{ companies: User[] }>("/auth/companies")
            : Promise.resolve({ data: { companies: [] as User[] } });

        const [jobsResponse, companiesResponse, extraResponse] =
          await Promise.all([jobsRequest, companiesRequest, extraRequest]);

        setJobs(jobsResponse.data);
        setCompanies(companiesResponse.data.companies);

        if (user.role === "student" && extraResponse) {
          setApplications(
            (extraResponse as { data: StudentApplication[] }).data,
          );
        }

        if (user.role === "admin" && extraResponse) {
          setAnalytics((extraResponse as { data: Analytics }).data);
        }
      } catch (dashboardError) {
        setError(parseError(dashboardError));
      } finally {
        setIsBooting(false);
      }
    };

    void loadDashboard();
  }, [user]);

  const resetTransientState = () => {
    setMessage("");
    setError("");
  };

  const refreshUserState = (nextUser: User) => {
    setUser(nextUser);
    setProfileForm(toProfileForm(nextUser));
  };

  const handleAuthFormChange = (field: keyof AuthForm, value: string) => {
    setAuthForm((current) => ({ ...current, [field]: value }));
  };

  const handleProfileChange = (field: keyof AuthForm, value: string) => {
    setProfileForm((current) => ({ ...current, [field]: value }));
  };

  const handleJobFormChange = (field: keyof JobForm, value: string) => {
    setJobForm((current) => ({ ...current, [field]: value }));
  };

  const handlePasswordChange = (field: keyof PasswordForm, value: string) => {
    setPasswordForm((current) => ({ ...current, [field]: value }));
  };

  const loadJobs = async () => {
    const { data } = await api.get<Job[]>("/jobs");
    setJobs(data);
  };

  const loadApplications = async () => {
    const { data } = await api.get<StudentApplication[]>(
      "/jobs/student/applications",
    );
    setApplications(data);
  };

  const loadCompanies = async () => {
    const { data } = await api.get<{ companies: User[] }>("/auth/companies");
    setCompanies(data.companies);
  };

  const loadAnalytics = async () => {
    const { data } = await api.get<Analytics>("/admin/dashboard");
    setAnalytics(data);
  };

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetTransientState();

    if (
      authMode === "register" &&
      authForm.password !== authForm.confirmPassword
    ) {
      setError("Password doesn't match");
      return;
    }

    setIsSubmitting(true);

    try {
      if (authMode === "register") {
        const formData = new FormData();
        Object.entries(authForm).forEach(([key, value]) => {
          const skipKeys = ["confirmPassword", "designation"];
          if (!skipKeys.includes(key)) {
            formData.append(key, value);
          }
        });
        if (authForm.role === "company") {
          formData.set("name", authForm.companyName);
          formData.delete("usn");
          formData.delete("year");
          formData.delete("department");
          formData.delete("cgpa");
          formData.delete("skills");
        }
        formData.set("cgpa", String(Number(authForm.cgpa) || 0));
        if (authResumeFile) {
          formData.append("resume", authResumeFile);
        }

        const { data } = await api.post<{ message: string }>(
          "/auth/register",
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );

        setMessage(data.message);
        setAuthMode("login");
        setAuthResumeFile(null);
        setAuthForm((current) => ({ ...emptyAuthForm, email: current.email }));
      } else {
        const { data } = await api.post<{ token: string; user: User }>(
          "/auth/login",
          {
            email: authForm.email,
            password: authForm.password,
          },
        );

        setToken(data.token);
        refreshUserState(data.user);
        setAuthForm(emptyAuthForm);
      }
    } catch (submitError) {
      setError(parseError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetTransientState();
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", profileForm.name);

      if (user.role === "student") {
        formData.append("usn", profileForm.usn);
        formData.append("year", profileForm.year);
        formData.append("department", profileForm.department);
        formData.append("cgpa", String(Number(profileForm.cgpa) || 0));
        formData.append("skills", profileForm.skills);
      }

      if (user.role === "company") {
        formData.append("companyName", profileForm.companyName);
        formData.append("companyDescription", profileForm.companyDescription);
        formData.append("designation", profileForm.designation);
      }

      if (user.role === "student" && profileResumeFile) {
        formData.append("resume", profileResumeFile);
      } else if (user.role === "student" && resumeMarkedForDeletion) {
        formData.append("resumeURL", "");
      }

      const { data } = await api.put<{ message: string; user: User }>(
        "/auth/profile",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      refreshUserState(data.user);
      setProfileResumeFile(null);
      setResumeMarkedForDeletion(false);
      setResumeInputKey((current) => current + 1);
      setMessage(data.message);
      setProfileMenuOpen(false);
    } catch (saveError) {
      setError(parseError(saveError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.put<{ message: string }>(
        "/auth/change-password",
        {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        },
      );

      setMessage(data.message);
      setPasswordForm(emptyPasswordForm);
      setProfileMenuOpen(false);
    } catch (passwordError) {
      setError(parseError(passwordError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApply = async (jobId: string) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.post<{ message: string }>(
        `/jobs/${jobId}/apply`,
      );
      setMessage(data.message);
      await Promise.all([loadJobs(), loadApplications()]);
    } catch (applyError) {
      setError(parseError(applyError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateJob = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.post<{ message: string }>("/jobs/create", {
        ...jobForm,
        minCGPA: Number(jobForm.minCGPA) || 0,
      });

      setMessage(data.message);
      setJobForm(emptyJobForm);
      await loadJobs();
    } catch (createError) {
      setError(parseError(createError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateJobDeadline = async (
    jobId: string,
    applicationDeadline: string,
  ) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/jobs/${jobId}/deadline`,
        {
          applicationDeadline,
        },
      );

      setMessage(data.message);
      if (user?.role === "admin") {
        await loadAnalytics();
      } else {
        await loadJobs();
      }
    } catch (deadlineError) {
      setError(parseError(deadlineError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateApplicant = async (
    jobId: string,
    studentId: string,
    status: "shortlisted" | "selected" | "rejected",
  ) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const reason =
        status === "rejected"
          ? window.prompt("Reason for rejecting this applicant") || ""
          : "";
      const { data } = await api.patch<{ message: string }>(
        `/jobs/${jobId}/applicants/${studentId}`,
        { status, reason },
      );

      setMessage(data.message);
      await loadJobs();
    } catch (updateError) {
      setError(parseError(updateError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleScheduleInterview = async (
    jobId: string,
    studentId: string,
    interviewForm: InterviewForm,
  ) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/jobs/${jobId}/applicants/${studentId}/interview`,
        interviewForm,
      );

      setMessage(data.message);
      await loadJobs();
    } catch (scheduleError) {
      setError(parseError(scheduleError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveUser = async (userId: string) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/admin/users/${userId}/approve`,
      );
      setMessage(data.message);
      await Promise.all([loadAnalytics(), loadCompanies()]);
    } catch (approveError) {
      setError(parseError(approveError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveProfileUpdate = async (userId: string) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/admin/users/${userId}/profile-update/approve`,
      );
      setMessage(data.message);
      await Promise.all([loadAnalytics(), loadCompanies()]);
    } catch (approveError) {
      setError(parseError(approveError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveJob = async (jobId: string) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/admin/jobs/${jobId}/approve`,
      );
      setMessage(data.message);
      await loadAnalytics();
    } catch (approveError) {
      setError(parseError(approveError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectJob = async (jobId: string) => {
    resetTransientState();
    const reason = window.prompt("Reason for rejecting this job") || "";
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/admin/jobs/${jobId}/reject`,
        { reason },
      );
      setMessage(data.message);
      await loadAnalytics();
    } catch (rejectError) {
      setError(parseError(rejectError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectProfileUpdate = async (userId: string) => {
    resetTransientState();
    const reason =
      window.prompt("Reason for rejecting this profile update") || "";
    setIsSubmitting(true);

    try {
      const { data } = await api.patch<{ message: string }>(
        `/admin/users/${userId}/profile-update/reject`,
        { reason },
      );
      setMessage(data.message);
      await loadAnalytics();
    } catch (rejectError) {
      setError(parseError(rejectError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    resetTransientState();
    setIsSubmitting(true);

    try {
      const { data } = await api.delete<{ message: string }>(
        `/admin/users/${userId}`,
      );
      setMessage(data.message);
      await Promise.all([loadAnalytics(), loadCompanies()]);
    } catch (deleteError) {
      setError(parseError(deleteError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    setToken("");
    setUser(null);
    setAuthForm(emptyAuthForm);
    setProfileForm(emptyAuthForm);
    setJobForm(emptyJobForm);
    setPasswordForm(emptyPasswordForm);
    setJobs([]);
    setApplications([]);
    setCompanies([]);
    setAnalytics(emptyAnalytics);
    setAuthResumeFile(null);
    setProfileResumeFile(null);
    setResumeMarkedForDeletion(false);
    setResumeInputKey((current) => current + 1);
    setProfileMenuOpen(false);
    resetTransientState();
  };

  if (!user) {
    return (
      <AuthScreen
        authMode={authMode}
        authForm={authForm}
        message={message}
        error={error}
        isSubmitting={isSubmitting || isBooting}
        yearOptions={yearOptions}
        departmentOptions={departmentOptions}
        authResumeFile={authResumeFile}
        onModeChange={(mode) => {
          resetTransientState();
          setAuthMode(mode);
        }}
        onFormChange={handleAuthFormChange}
        onResumeChange={setAuthResumeFile}
        onSubmit={handleAuthSubmit}
      />
    );
  }

  return (
    <main className="dashboard-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Placement portal</p>
          <h1>
            {user.role === "admin"
              ? "Admin Panel"
              : user.companyName || user.name}
          </h1>
          <span>
            {user.role === "student"
              ? "View jobs, track application status, and manage your profile."
              : user.role === "company"
                ? "Manage jobs and applicants."
                : "Manage students, companies, approvals, and deletions."}
          </span>
        </div>
        <div className="topbar-actions">
          <button
            className="profile-icon-button"
            onClick={() => setProfileMenuOpen((current) => !current)}
            type="button"
          >
            {user.name.slice(0, 1).toUpperCase()}
          </button>
          <button
            className="secondary-button"
            onClick={handleLogout}
            type="button"
          >
            Logout
          </button>
        </div>
      </section>

      {profileMenuOpen ? (
        <section className="panel profile-popover">
          <div className="panel-heading">
            <h3>Profile</h3>
            <span>Update your details here.</span>
          </div>

          <form className="grid-form" onSubmit={handleProfileSave}>
            <label>
              <span>Name</span>
              <input
                value={profileForm.name}
                onChange={(event) =>
                  handleProfileChange("name", event.target.value)
                }
              />
            </label>

            {user.role === "student" ? (
              <>
                <label>
                  <span>USN</span>
                  <input
                    value={profileForm.usn}
                    onChange={(event) =>
                      handleProfileChange("usn", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Year</span>
                  <select
                    value={profileForm.year}
                    onChange={(event) =>
                      handleProfileChange("year", event.target.value)
                    }
                  >
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Department</span>
                  <select
                    value={profileForm.department}
                    onChange={(event) =>
                      handleProfileChange("department", event.target.value)
                    }
                  >
                    {departmentOptions.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>CGPA</span>
                  <input
                    value={profileForm.cgpa}
                    onChange={(event) =>
                      handleProfileChange("cgpa", event.target.value)
                    }
                  />
                </label>
                <label className="full-span">
                  <span>Skills</span>
                  <input
                    value={profileForm.skills}
                    onChange={(event) =>
                      handleProfileChange("skills", event.target.value)
                    }
                    placeholder="Java, React, SQL"
                  />
                </label>
                <div className="full-span file-label">
                  <span>Resume</span>
                  <div className="resume-control">
                    <input
                      accept="application/pdf,.pdf"
                      className="file-input-hidden"
                      id="profile-resume"
                      key={resumeInputKey}
                      type="file"
                      onChange={(event) => {
                        setProfileResumeFile(event.target.files?.[0] || null);
                        setResumeMarkedForDeletion(false);
                      }}
                    />
                    <label
                      className="file-picker-button"
                      htmlFor="profile-resume"
                    >
                      Choose File
                    </label>
                    <div className="resume-file-row">
                      {resumeLinkURL ? (
                        <a
                          className="resume-file-name"
                          href={resumeLinkURL}
                          rel="noreferrer"
                          target="_blank"
                        >
                          {resumeDisplayName}
                        </a>
                      ) : (
                        <span className="resume-file-name">
                          {resumeDisplayName}
                        </span>
                      )}
                      {hasResumeToDelete ? (
                        <button
                          aria-label="Delete resume"
                          className="icon-delete-button"
                          title="Delete resume"
                          type="button"
                          onClick={() => {
                            setProfileResumeFile(null);
                            setResumeMarkedForDeletion(true);
                            setResumeInputKey((current) => current + 1);
                          }}
                        >
                          &times;
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="resume-actions">
                    {resumeMarkedForDeletion ? (
                      <small>
                        Save profile to submit resume removal for admin
                        approval.
                      </small>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}

            {user.role === "company" ? (
              <>
                <label>
                  <span>Company Name</span>
                  <input
                    value={profileForm.companyName}
                    onChange={(event) =>
                      handleProfileChange("companyName", event.target.value)
                    }
                  />
                </label>
                <label className="full-span">
                  <span>Overview</span>
                  <textarea
                    rows={4}
                    value={profileForm.companyDescription}
                    onChange={(event) =>
                      handleProfileChange(
                        "companyDescription",
                        event.target.value,
                      )
                    }
                  />
                </label>
              </>
            ) : null}

            <div className="full-span action-row">
              <button
                className="primary-button"
                disabled={isSubmitting}
                type="submit"
              >
                Save Profile
              </button>
            </div>
          </form>

          {user.role !== "admin" ? (
            <form
              className="grid-form profile-password-form"
              onSubmit={handlePasswordSave}
            >
              <label>
                <span>Current Password</span>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(event) =>
                    handlePasswordChange("currentPassword", event.target.value)
                  }
                />
              </label>
              <label>
                <span>New Password</span>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(event) =>
                    handlePasswordChange("newPassword", event.target.value)
                  }
                />
              </label>
              <div className="full-span action-row">
                <button
                  className="secondary-button"
                  disabled={isSubmitting}
                  type="submit"
                >
                  Change Password
                </button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}

      {message ? <p className="banner success">{message}</p> : null}
      {error ? <p className="banner error">{error}</p> : null}
      {isBooting ? <p className="banner neutral">Loading...</p> : null}

      <div className="dashboard-content">
        {user.role === "student" ? (
          <StudentDashboard
            jobs={jobs}
            applications={applications}
            isSubmitting={isSubmitting}
            onApply={handleApply}
          />
        ) : null}

        {user.role === "company" ? (
          <CompanyDashboard
            jobForm={jobForm}
            jobs={jobs}
            isSubmitting={isSubmitting}
            onJobFormChange={handleJobFormChange}
            onCreateJob={handleCreateJob}
            onUpdateApplicant={handleUpdateApplicant}
            onScheduleInterview={handleScheduleInterview}
            onUpdateJobDeadline={handleUpdateJobDeadline}
          />
        ) : null}

        {user.role === "admin" ? (
          <AdminDashboard
            analytics={analytics}
            apiRoot={API_ROOT}
            isSubmitting={isSubmitting}
            onApproveUser={handleApproveUser}
            onApproveProfileUpdate={handleApproveProfileUpdate}
            onRejectProfileUpdate={handleRejectProfileUpdate}
            onApproveJob={handleApproveJob}
            onRejectJob={handleRejectJob}
            onDeleteUser={handleDeleteUser}
          />
        ) : null}
      </div>
    </main>
  );
}

export default App;
