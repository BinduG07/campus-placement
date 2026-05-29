import { FormEvent, useState } from "react";
import { InterviewForm, Job, JobForm } from "./types";

type CompanyDashboardProps = {
  jobForm: JobForm;
  jobs: Job[];
  isSubmitting: boolean;
  onJobFormChange: (field: keyof JobForm, value: string) => void;
  onCreateJob: (event: FormEvent<HTMLFormElement>) => void;
  onUpdateApplicant: (
    jobId: string,
    studentId: string,
    status: "shortlisted" | "selected" | "rejected",
  ) => void;
  onScheduleInterview: (
    jobId: string,
    studentId: string,
    interviewForm: InterviewForm,
  ) => void;
  onUpdateJobDeadline: (jobId: string, applicationDeadline: string) => void;
};

const toDateTimeInputValue = (deadline?: string | null) => {
  if (!deadline) {
    return "";
  }

  const date = new Date(deadline);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
};

function CompanyDashboard({
  jobForm,
  jobs,
  isSubmitting,
  onJobFormChange,
  onCreateJob,
  onUpdateApplicant,
  onScheduleInterview,
  onUpdateJobDeadline,
}: CompanyDashboardProps) {
  const [interviewForms, setInterviewForms] = useState<Record<string, InterviewForm>>({});
  const [deadlineForms, setDeadlineForms] = useState<Record<string, string>>({});
  const [applicantSearch, setApplicantSearch] = useState("");
  const normalizedApplicantSearch = applicantSearch.toLowerCase().trim();

  const getInterviewForm = (key: string): InterviewForm =>
    interviewForms[key] || {
      scheduledAt: "",
      mode: "Offline",
      venue: "",
      notes: "",
    };

  const updateInterviewForm = (
    key: string,
    field: keyof InterviewForm,
    value: string,
  ) => {
    setInterviewForms((current) => ({
      ...current,
      [key]: {
        ...getInterviewForm(key),
        [field]: value,
      },
    }));
  };

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <h3>Create Job</h3>
          <span>Add a new job post.</span>
        </div>

        <form className="grid-form" onSubmit={onCreateJob}>
          <label>
            <span>Job Title</span>
            <input
              value={jobForm.title}
              onChange={(event) => onJobFormChange("title", event.target.value)}
            />
          </label>
          <label>
            <span>Location</span>
            <input
              value={jobForm.location}
              onChange={(event) => onJobFormChange("location", event.target.value)}
            />
          </label>
          <label>
            <span>Package</span>
            <input
              value={jobForm.packageOffered}
              onChange={(event) => onJobFormChange("packageOffered", event.target.value)}
            />
          </label>
          <label>
            <span>Minimum CGPA</span>
            <input
              value={jobForm.minCGPA}
              onChange={(event) => onJobFormChange("minCGPA", event.target.value)}
            />
          </label>
          <label>
            <span>Application Deadline</span>
            <input
              type="datetime-local"
              required
              value={jobForm.applicationDeadline}
              onChange={(event) =>
                onJobFormChange("applicationDeadline", event.target.value)
              }
            />
          </label>
          <label className="full-span">
            <span>Eligible Departments</span>
            <input
              value={jobForm.eligibleBranches}
              onChange={(event) => onJobFormChange("eligibleBranches", event.target.value)}
              placeholder="CSE, ISE, ECE"
            />
          </label>
          <label className="full-span">
            <span>Required Skills</span>
            <input
              value={jobForm.requiredSkills}
              onChange={(event) => onJobFormChange("requiredSkills", event.target.value)}
              placeholder="React, Java, SQL"
            />
          </label>
          <label className="full-span">
            <span>Description</span>
            <textarea
              rows={4}
              value={jobForm.description}
              onChange={(event) => onJobFormChange("description", event.target.value)}
            />
          </label>
          <div className="full-span action-row">
            <button
              className="primary-button"
              disabled={isSubmitting || !jobForm.applicationDeadline}
              type="submit"
            >
              Submit Job
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Applicants</h3>
          <span>Manage applicants for your jobs.</span>
        </div>

        <div className="department-toolbar">
          <label className="year-search">
            <span>Search Applicants</span>
            <input
              value={applicantSearch}
              onChange={(event) => setApplicantSearch(event.target.value)}
              placeholder="Name, department, skill"
            />
          </label>
        </div>

        <div className="card-grid">
          {jobs.map((job) => {
            const applicants = job.applicants.filter((applicant) => {
              const searchable = [
                applicant.student.name,
                applicant.student.email,
                applicant.student.department,
                applicant.student.cgpa,
                applicant.student.skills.join(" "),
                applicant.status,
              ]
                .join(" ")
                .toLowerCase();

              return searchable.includes(normalizedApplicantSearch);
            });
            const deadlineValue =
              deadlineForms[job._id] ?? toDateTimeInputValue(job.applicationDeadline);

            return (
            <article className="data-card" key={job._id}>
              <div className="card-title">
                <div>
                  <p>{job.companyName}</p>
                  <h4>{job.title}</h4>
                </div>
                <span>{job.applicants.length} applicants</span>
              </div>
              <p className={`pill pill-${job.approvalStatus}`}>
                {job.approvalStatus} by admin
              </p>
              <p className="detail-item">
                <strong>Deadline:</strong>{" "}
                {job.applicationDeadline
                  ? new Date(job.applicationDeadline).toLocaleString()
                  : "Not set"}
              </p>
              <form
                className="interview-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  onUpdateJobDeadline(job._id, deadlineValue);
                }}
              >
                <label>
                  <span>Update Deadline</span>
                  <input
                    required
                    type="datetime-local"
                    value={deadlineValue}
                    onChange={(event) =>
                      setDeadlineForms((current) => ({
                        ...current,
                        [job._id]: event.target.value,
                      }))
                    }
                  />
                </label>
                <button className="secondary-button small" disabled={isSubmitting} type="submit">
                  Update Deadline
                </button>
              </form>
              {job.rejectionReason ? (
                <p className="detail-item">
                  <strong>Reject Reason:</strong> {job.rejectionReason}
                </p>
              ) : null}

              {applicants.length === 0 ? (
                <p className="empty-copy">No applicants yet.</p>
              ) : (
                <div className="applicant-stack">
                  {applicants.map((applicant) => (
                    <div className="applicant-card" key={applicant.student._id}>
                      <div>
                        <strong>{applicant.student.name}</strong>
                        <span>
                          {applicant.student.department} | CGPA {applicant.student.cgpa}
                        </span>
                        {applicant.rejectionReason ? (
                          <p className="detail-item">
                            <strong>Reject Reason:</strong> {applicant.rejectionReason}
                          </p>
                        ) : null}
                      </div>
                      <div className="status-row">
                        <span className={`pill pill-${applicant.status}`}>
                          {applicant.status}
                        </span>
                        <div className="inline-actions">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateApplicant(job._id, applicant.student._id, "shortlisted")
                            }
                          >
                            Shortlist
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateApplicant(job._id, applicant.student._id, "selected")
                            }
                          >
                            Select
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateApplicant(job._id, applicant.student._id, "rejected")
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                      <form
                        className="interview-form"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const key = `${job._id}-${applicant.student._id}`;
                          onScheduleInterview(
                            job._id,
                            applicant.student._id,
                            getInterviewForm(key),
                          );
                        }}
                      >
                        <label>
                          <span>Interview Time</span>
                          <input
                            type="datetime-local"
                            value={getInterviewForm(`${job._id}-${applicant.student._id}`).scheduledAt}
                            onChange={(event) =>
                              updateInterviewForm(
                                `${job._id}-${applicant.student._id}`,
                                "scheduledAt",
                                event.target.value,
                              )
                            }
                          />
                        </label>
                        <label>
                          <span>Mode</span>
                          <select
                            value={getInterviewForm(`${job._id}-${applicant.student._id}`).mode}
                            onChange={(event) =>
                              updateInterviewForm(
                                `${job._id}-${applicant.student._id}`,
                                "mode",
                                event.target.value,
                              )
                            }
                          >
                            <option value="Offline">Offline</option>
                            <option value="Online">Online</option>
                          </select>
                        </label>
                        <label>
                          <span>Venue / Link</span>
                          <input
                            value={getInterviewForm(`${job._id}-${applicant.student._id}`).venue}
                            onChange={(event) =>
                              updateInterviewForm(
                                `${job._id}-${applicant.student._id}`,
                                "venue",
                                event.target.value,
                              )
                            }
                          />
                        </label>
                        <label>
                          <span>Notes</span>
                          <input
                            value={getInterviewForm(`${job._id}-${applicant.student._id}`).notes}
                            onChange={(event) =>
                              updateInterviewForm(
                                `${job._id}-${applicant.student._id}`,
                                "notes",
                                event.target.value,
                              )
                            }
                          />
                        </label>
                        {applicant.interview?.scheduledAt ? (
                          <p className="detail-item">
                            <strong>Scheduled:</strong>{" "}
                            {new Date(applicant.interview.scheduledAt).toLocaleString()}
                          </p>
                        ) : null}
                        <button className="secondary-button small" disabled={isSubmitting} type="submit">
                          Schedule Interview
                        </button>
                      </form>
                    </div>
                  ))}
                </div>
              )}
            </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

export default CompanyDashboard;
