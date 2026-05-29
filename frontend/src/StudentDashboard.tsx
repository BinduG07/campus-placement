import { useState } from "react";
import { Job, StudentApplication } from "./types";

const getTimelineSteps = (application: StudentApplication) => [
  {
    label: "Applied",
    active: true,
    detail: application.appliedAt
      ? new Date(application.appliedAt).toLocaleDateString()
      : "",
  },
  {
    label: "Shortlisted",
    active: ["shortlisted", "selected"].includes(application.status),
    detail: application.status === "rejected" ? "Not shortlisted" : "",
  },
  {
    label: "Interview",
    active: Boolean(application.interview?.scheduledAt),
    detail: application.interview?.scheduledAt
      ? `${new Date(application.interview.scheduledAt).toLocaleString()}${
          application.interview.venue ? ` | ${application.interview.venue}` : ""
        }`
      : "",
  },
  {
    label: application.status === "rejected" ? "Rejected" : "Selected",
    active: ["selected", "rejected"].includes(application.status),
    detail: ["selected", "rejected"].includes(application.status)
      ? application.status
      : "Pending",
  },
];

const formatDeadline = (...deadlines: Array<string | null | undefined>) => {
  const deadline = deadlines.find(Boolean);

  return deadline ? new Date(deadline).toLocaleString() : "No deadline set";
};

type StudentDashboardProps = {
  jobs: Job[];
  applications: StudentApplication[];
  isSubmitting: boolean;
  onApply: (jobId: string) => void;
};

function StudentDashboard({ jobs, applications, isSubmitting, onApply }: StudentDashboardProps) {
  const [jobSearch, setJobSearch] = useState("");
  const normalizedSearch = jobSearch.toLowerCase().trim();
  const filteredJobs = jobs.filter((job) => {
    const searchable = [
      job.title,
      job.companyName,
      job.location,
      job.packageOffered,
      job.eligibleBranches.join(" "),
      job.requiredSkills.join(" "),
    ]
      .join(" ")
      .toLowerCase();

    return searchable.includes(normalizedSearch);
  });

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <h3>Jobs</h3>
          <span>Apply job</span>
        </div>

        <div className="department-toolbar">
          <label className="year-search">
            <span>Search Jobs</span>
            <input
              value={jobSearch}
              onChange={(event) => setJobSearch(event.target.value)}
              placeholder="Company, skill, department"
            />
          </label>
        </div>

        <div className="card-grid">
          {filteredJobs.map((job) => {
            const hasDeadline = Boolean(job.applicationDeadline || job.deadline || job.lastDate);
            const canApply =
              hasDeadline &&
              Boolean(job.eligibility?.eligible) &&
              !job.alreadyApplied &&
              !job.placementLocked &&
              !job.deadlinePassed &&
              !isSubmitting;
            const applyLabel = job.alreadyApplied
              ? "Applied"
              : job.placementLocked
                ? "Already Placed"
              : !hasDeadline
                ? "Apply"
                : job.deadlinePassed
                ? "Deadline Passed"
                : "Apply";

            return (
            <article className="data-card" key={job._id}>
              <div className="card-title">
                <div>
                  <h4>
                    {job.title} - {job.companyName}
                  </h4>
                </div>
              </div>

              <div className="detail-list">
                <p className="detail-item">
                  <strong>Place:</strong> {job.location || "Location TBD"}
                </p>
                <p className="detail-item">
                  <strong>Package:</strong> {job.packageOffered || "Package TBD"}
                </p>
                <p className="detail-item">
                  <strong>Minimum CGPA:</strong> {job.minCGPA}
                </p>
                <p className="detail-item">
                  <strong>Deadline:</strong>{" "}
                  {formatDeadline(job.applicationDeadline, job.deadline, job.lastDate)}
                </p>
                {job.eligibleBranches.length ? (
                  <p className="detail-item">
                    <strong>Departments:</strong> {job.eligibleBranches.join(", ")}
                  </p>
                ) : null}
                <p className="detail-item">
                  <strong>Skills Required:</strong>{" "}
                  {job.requiredSkills.length ? job.requiredSkills.join(", ") : "Not specified"}
                </p>
                <p className="detail-item">
                  <strong>Description:</strong> {job.description || "No description added."}
                </p>
              </div>

              <button
                className="primary-button"
                disabled={!canApply}
                onClick={() => onApply(job._id)}
                type="button"
              >
                {applyLabel}
              </button>
            </article>
            );
          })}
          {filteredJobs.length === 0 ? <p className="empty-copy">No jobs available.</p> : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Applications</h3>
          <span>Your application status list.</span>
        </div>

        <div className="list-wrap vertical-list">
          {applications.map((application) => (
            <article className="application-timeline-card" key={application.job._id}>
              <div className="status-row">
                <div>
                  <strong>
                    {application.job.title} - {application.job.companyName}
                  </strong>
                  <p className="detail-item">
                    <strong>Deadline:</strong>{" "}
                    {formatDeadline(
                      application.job.applicationDeadline,
                      application.job.deadline,
                      application.job.lastDate,
                    )}
                  </p>
                </div>
                <span className={`pill pill-${application.status}`}>{application.status}</span>
              </div>
              <div className="timeline">
                {getTimelineSteps(application).map((step) => (
                  <div
                    className={`timeline-step ${step.active ? "active" : ""}`}
                    key={step.label}
                  >
                    <span className="timeline-dot" />
                    <strong>{step.label}</strong>
                    {step.detail ? <small>{step.detail}</small> : null}
                  </div>
                ))}
              </div>
              {application.interview?.notes ? (
                <p className="detail-item">
                  <strong>Interview Notes:</strong> {application.interview.notes}
                </p>
              ) : null}
              {application.rejectionReason ? (
                <p className="detail-item">
                  <strong>Reject Reason:</strong> {application.rejectionReason}
                </p>
              ) : null}
            </article>
          ))}
          {applications.length === 0 ? (
            <p className="empty-copy">No applications submitted yet.</p>
          ) : null}
        </div>
      </section>
    </>
  );
}

export default StudentDashboard;
