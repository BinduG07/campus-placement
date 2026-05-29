import { useState } from "react";
import { Analytics } from "./types";

type AdminDashboardProps = {
  analytics: Analytics;
  apiRoot: string;
  isSubmitting: boolean;
  onApproveUser: (userId: string) => void;
  onApproveProfileUpdate: (userId: string) => void;
  onRejectProfileUpdate: (userId: string) => void;
  onApproveJob: (jobId: string) => void;
  onRejectJob: (jobId: string) => void;
  onDeleteUser: (userId: string) => void;
};

const profileUpdateLabels: Record<string, string> = {
  name: "Name",
  usn: "USN",
  year: "Year",
  department: "Department",
  cgpa: "CGPA",
  skills: "Skills",
  resumeURL: "Resume",
  companyName: "Company Name",
  companyDescription: "Overview",
  designation: "Designation",
};

const formatProfileValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return value.join(", ") || "Empty";
  }

  return String(value ?? "Empty");
};

const exportCsv = (
  filename: string,
  rows: Array<Record<string, string | number | undefined>>,
) => {
  if (rows.length === 0) {
    return;
  }

  const headers = Object.keys(rows[0]);
  const escapeCell = (value: string | number | undefined) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escapeCell(row[header])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

function AdminDashboard({
  analytics,
  apiRoot,
  isSubmitting,
  onApproveUser,
  onApproveProfileUpdate,
  onRejectProfileUpdate,
  onApproveJob,
  onRejectJob,
  onDeleteUser,
}: AdminDashboardProps) {
  type StudentRow = Analytics["studentsByDepartment"][string][number];
  const [yearFilters, setYearFilters] = useState<Record<string, string>>({});
  const [studentSearch, setStudentSearch] = useState("");
  const departmentEntries = Object.entries(analytics.studentsByDepartment);
  const normalizedStudentSearch = studentSearch.toLowerCase().trim();

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <h3>Analytics</h3>
          <span>Placement health and approval workload.</span>
        </div>

        <div className="stats-grid">
          <article className="metric-card">
            <span>Students</span>
            <strong>{analytics.metrics.totalStudents}</strong>
          </article>
          <article className="metric-card">
            <span>Placed</span>
            <strong>{analytics.metrics.placedStudents}</strong>
          </article>
          <article className="metric-card">
            <span>Companies</span>
            <strong>{analytics.metrics.totalCompanies}</strong>
          </article>
          <article className="metric-card">
            <span>Jobs</span>
            <strong>{analytics.metrics.totalJobs}</strong>
          </article>
          <article className="metric-card">
            <span>Applications</span>
            <strong>{analytics.metrics.totalApplications}</strong>
          </article>
          <article className="metric-card">
            <span>Pending Approvals</span>
            <strong>{analytics.metrics.pendingApprovals + analytics.metrics.pendingJobs}</strong>
          </article>
        </div>

        <div className="two-column sub-panel">
          <div>
            <h4 className="section-title">Department Placement</h4>
            <div className="list-wrap vertical-list">
              {analytics.departmentAnalytics.map((entry) => (
                <div className="list-row" key={entry.department}>
                  <div>
                    <strong>{entry.department}</strong>
                    <span>
                      {entry.placedStudents}/{entry.totalStudents} placed
                    </span>
                  </div>
                  <span>{entry.placementPercentage}%</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="section-title">Company Hiring</h4>
            <div className="list-wrap vertical-list">
              {Object.entries(analytics.companyHiringCounts).map(([company, count]) => (
                <div className="list-row" key={company}>
                  <strong>{company}</strong>
                  <span>{count} selected</span>
                </div>
              ))}
              {Object.keys(analytics.companyHiringCounts).length === 0 ? (
                <p className="empty-copy">No selections recorded yet.</p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="inline-actions sub-panel">
          <button
            type="button"
            onClick={() =>
              exportCsv(
                "students.csv",
                analytics.allUsers
                  .filter((user) => user.role === "student")
                  .map((user) => ({
                    usn: user.usn,
                    name: user.name,
                    email: user.email,
                    year: user.year,
                    department: user.department,
                    cgpa: user.cgpa,
                    status: user.status,
                    skills: user.skills.join(", "),
                  })),
              )
            }
          >
            Export Students
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                "jobs.csv",
                analytics.allJobs.map((job) => ({
                  title: job.title,
                  company: job.companyName,
                  location: job.location,
                  package: job.packageOffered,
                  deadline: job.applicationDeadline
                    ? new Date(job.applicationDeadline).toLocaleString()
                    : "",
                  status: job.approvalStatus,
                  applicants: job.applicants.length,
                  rejectReason: job.rejectionReason,
                })),
              )
            }
          >
            Export Jobs
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                "placements.csv",
                analytics.allJobs.flatMap((job) =>
                  job.applicants
                    .filter((applicant) => applicant.status === "selected")
                    .map((applicant) => ({
                      student: applicant.student.name,
                      email: applicant.student.email,
                      department: applicant.student.department,
                      company: job.companyName,
                      job: job.title,
                      package: job.packageOffered,
                    })),
                ),
              )
            }
          >
            Export Placements
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Pending Jobs</h3>
        </div>

        <div className="card-grid">
          {analytics.pendingJobs.map((job) => (
            <article className="data-card" key={job._id}>
              <div className="card-title">
                <div>
                  <p>{job.companyName}</p>
                  <h4>{job.title}</h4>
                </div>
                <span>{job.packageOffered || "Package TBD"}</span>
              </div>
              <div className="detail-list">
                <p className="detail-item">
                  <strong>Location:</strong> {job.location || "Not specified"}
                </p>
                <p className="detail-item">
                  <strong>Minimum CGPA:</strong> {job.minCGPA}
                </p>
                <p className="detail-item">
                  <strong>Deadline:</strong>{" "}
                  {job.applicationDeadline
                    ? new Date(job.applicationDeadline).toLocaleString()
                    : "Company has not set deadline"}
                </p>
                <p className="detail-item">
                  <strong>Departments:</strong>{" "}
                  {job.eligibleBranches.length ? job.eligibleBranches.join(", ") : "All"}
                </p>
                <p className="detail-item">
                  <strong>Skills:</strong>{" "}
                  {job.requiredSkills.length ? job.requiredSkills.join(", ") : "Not specified"}
                </p>
                <p className="detail-item">
                  <strong>Description:</strong> {job.description || "No description added."}
                </p>
                {job.rejectionReason ? (
                  <p className="detail-item">
                    <strong>Reject Reason:</strong> {job.rejectionReason}
                  </p>
                ) : null}
              </div>
              <div className="inline-actions">
                <button
                  type="button"
                  onClick={() => onApproveJob(job._id)}
                  disabled={isSubmitting || !job.applicationDeadline}
                >
                  Approve Job
                </button>
                <button
                  type="button"
                  onClick={() => onRejectJob(job._id)}
                  disabled={isSubmitting}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
          {analytics.pendingJobs.length === 0 ? (
            <p className="empty-copy">No jobs pending approval.</p>
          ) : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Pending Profile Updates</h3>
        </div>

        <div className="list-wrap vertical-list">
          {analytics.pendingProfileUpdates.map((pendingUser) => {
            const updateEntries = Object.entries(
              pendingUser.pendingProfileUpdate || {},
            ).filter(([, value]) => value !== undefined);

            return (
              <article className="company-row" key={pendingUser.id}>
                <div className="company-copy">
                  <strong className="company-name">{pendingUser.name}</strong>
                  <p className="company-description">
                    {pendingUser.role} update requested
                    {pendingUser.pendingProfileUpdateRequestedAt
                      ? ` on ${new Date(
                          pendingUser.pendingProfileUpdateRequestedAt,
                        ).toLocaleDateString()}`
                      : ""}
                  </p>
                  <div className="detail-list">
                    {updateEntries.map(([field, value]) => {
                      const isResume = field === "resumeURL" && typeof value === "string";

                      return (
                        <p className="detail-item" key={field}>
                          <strong>{profileUpdateLabels[field] || field}:</strong>{" "}
                          {isResume ? (
                            <a
                              className="file-link"
                              href={`${apiRoot}${value}`}
                              rel="noreferrer"
                              target="_blank"
                            >
                              View resume
                            </a>
                          ) : (
                            formatProfileValue(value)
                          )}
                        </p>
                      );
                    })}
                  </div>
                </div>
                <div className="inline-actions">
                  <button
                    type="button"
                    onClick={() => onApproveProfileUpdate(pendingUser.id)}
                    disabled={isSubmitting}
                  >
                    Approve Update
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectProfileUpdate(pendingUser.id)}
                    disabled={isSubmitting}
                  >
                    Reject
                  </button>
                </div>
              </article>
            );
          })}
          {analytics.pendingProfileUpdates.length === 0 ? (
            <p className="empty-copy">No profile updates pending approval.</p>
          ) : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Companies</h3>
        </div>

        <div className="list-wrap vertical-list">
          {analytics.companies.map((company) => (
            <article className="company-row" key={company.id}>
              <div className="company-copy">
                <strong className="company-name">
                  {company.companyName || company.name}
                </strong>
                <p className="company-description">
                  {company.companyDescription || "No overview added."}
                </p>
              </div>
              <div className="inline-actions">
                {company.status === "pending" ? (
                  <button
                    type="button"
                    onClick={() => onApproveUser(company.id)}
                    disabled={isSubmitting}
                  >
                    Approve
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onDeleteUser(company.id)}
                  disabled={isSubmitting}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
          {analytics.companies.length === 0 ? (
            <p className="empty-copy">No companies found.</p>
          ) : null}
        </div>
      </section>

      {departmentEntries.map(([department, departmentStudents]) => {
        const availableYears = Array.from(
          new Set(departmentStudents.map((student) => student.year)),
        ).filter(Boolean);
        const selectedYear = yearFilters[department] || "All";
        const students: StudentRow[] = departmentStudents.filter((student) => {
          const matchesYear = selectedYear === "All" ? true : student.year === selectedYear;
          const searchable = [student.usn, student.name, student.email, student.department]
            .join(" ")
            .toLowerCase();

          return matchesYear && searchable.includes(normalizedStudentSearch);
        });

        return (
        <section className="panel" key={department}>
          <div className="panel-heading">
            <h3>{department} Students</h3>
          </div>

          <div className="department-toolbar">
            <label className="year-search">
              <span>Search</span>
              <input
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
                placeholder="USN, name, email"
              />
            </label>
            <label className="year-search">
              <span>Year</span>
              <select
                value={selectedYear}
                onChange={(event) =>
                  setYearFilters((current) => ({
                    ...current,
                    [department]: event.target.value,
                  }))
                }
              >
                <option value="All">All</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>USN</th>
                  <th>Name</th>
                  <th>Email ID</th>
                  <th>Year</th>
                  <th>Department</th>
                  <th>CGPA</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.usn}</td>
                    <td>{student.name}</td>
                    <td>{student.email}</td>
                    <td>{student.year}</td>
                    <td>{student.department}</td>
                    <td>{student.cgpa}</td>
                    <td>
                      <div className="inline-actions">
                        {student.status === "pending" ? (
                          <button
                            type="button"
                            onClick={() => onApproveUser(student.id)}
                            disabled={isSubmitting}
                          >
                            Approve
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onDeleteUser(student.id)}
                          disabled={isSubmitting}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {students.length === 0 ? (
            <p className="empty-copy">No students found for this filter.</p>
          ) : null}
        </section>
        );
      })}

      {departmentEntries.length === 0 ? (
        <section className="panel">
          <p className="empty-copy">No students found.</p>
        </section>
      ) : null}
    </>
  );
}

export default AdminDashboard;
