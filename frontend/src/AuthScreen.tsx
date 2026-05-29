import { FormEvent } from "react";
import { AuthForm, AuthMode, Role } from "./types";

type AuthScreenProps = {
  authMode: AuthMode;
  authForm: AuthForm;
  message: string;
  error: string;
  isSubmitting: boolean;
  yearOptions: string[];
  departmentOptions: string[];
  authResumeFile: File | null;
  onModeChange: (mode: AuthMode) => void;
  onFormChange: (field: keyof AuthForm, value: string) => void;
  onResumeChange: (file: File | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

function AuthScreen({
  authMode,
  authForm,
  message,
  error,
  isSubmitting,
  yearOptions,
  departmentOptions,
  authResumeFile,
  onModeChange,
  onFormChange,
  onResumeChange,
  onSubmit,
}: AuthScreenProps) {
  const isRegister = authMode === "register";
  const showStudentFields = isRegister && authForm.role === "student";
  const showCompanyFields = isRegister && authForm.role === "company";
  const showGenericName = isRegister && authForm.role !== "company";
  const passwordMismatch =
    isRegister &&
    authForm.confirmPassword.length > 0 &&
    authForm.password !== authForm.confirmPassword;

  return (
    <main className="auth-layout login-theme">
      <section className="hero-panel">
        <p className="eyebrow">Placement Portal</p>
        <h1>Students, companies, and admin in one clean workflow.</h1>
        <p className="hero-copy">
          Register students with academic details, manage companies, and track
          job applications from a single portal.
        </p>

        <div className="hero-grid">
          <article>
            <strong>Students</strong>
            <span>USN, year, department, CGPA, profile, resume</span>
          </article>
          <article>
            <strong>Companies</strong>
            <span>Company details, description, jobs, applicants</span>
          </article>
          <article>
            <strong>Admin</strong>
            <span>Approve, remove, and view department-wise student data</span>
          </article>
        </div>
      </section>

      <section className="form-panel">
        <div className="auth-card">
          <div className="mode-switch">
            <button
              className={authMode === "login" ? "active" : ""}
              type="button"
              onClick={() => onModeChange("login")}
            >
              Login
            </button>
            <button
              className={authMode === "register" ? "active" : ""}
              type="button"
              onClick={() => onModeChange("register")}
            >
              Register
            </button>
          </div>

          <form className="stack-form" onSubmit={onSubmit}>
            {isRegister ? (
              <label>
                <span>Role</span>
                <select
                  value={authForm.role}
                  onChange={(event) => onFormChange("role", event.target.value as Role)}
                >
                  <option value="student">Student</option>
                  <option value="company">Company</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            ) : null}

            {showGenericName ? (
              <label>
                <span>Name</span>
                <input
                  value={authForm.name}
                  onChange={(event) => onFormChange("name", event.target.value)}
                />
              </label>
            ) : null}

            <label>
              <span>Email ID</span>
              <input
                type="email"
                value={authForm.email}
                onChange={(event) => onFormChange("email", event.target.value)}
              />
            </label>

            <label>
              <span>Password</span>
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => onFormChange("password", event.target.value)}
              />
            </label>

            {isRegister ? (
              <label>
                <span>Confirm Password</span>
                <input
                  type="password"
                  value={authForm.confirmPassword}
                  onChange={(event) =>
                    onFormChange("confirmPassword", event.target.value)
                  }
                />
                {passwordMismatch ? (
                  <small className="status error">Password doesn't match</small>
                ) : null}
              </label>
            ) : null}

            {showStudentFields ? (
              <>
                <label>
                  <span>USN</span>
                  <input
                    value={authForm.usn}
                    onChange={(event) => onFormChange("usn", event.target.value)}
                  />
                </label>
                <label>
                  <span>Year</span>
                  <select
                    value={authForm.year}
                    onChange={(event) => onFormChange("year", event.target.value)}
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
                    value={authForm.department}
                    onChange={(event) => onFormChange("department", event.target.value)}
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
                    value={authForm.cgpa}
                    onChange={(event) => onFormChange("cgpa", event.target.value)}
                  />
                </label>
                <label>
                  <span>Skills</span>
                  <input
                    value={authForm.skills}
                    onChange={(event) => onFormChange("skills", event.target.value)}
                    placeholder="Java, React, SQL"
                  />
                </label>
                <label className="file-label">
                  <span>Resume File</span>
                  <input
                    accept="application/pdf,.pdf"
                    type="file"
                    onChange={(event) => onResumeChange(event.target.files?.[0] || null)}
                  />
                  {authResumeFile ? <small>{authResumeFile.name}</small> : null}
                </label>
              </>
            ) : null}

            {showCompanyFields ? (
              <>
                <label>
                  <span>Company Name</span>
                  <input
                    value={authForm.companyName}
                    onChange={(event) => onFormChange("companyName", event.target.value)}
                  />
                </label>
                <label className="full-span">
                  <span>Overview</span>
                  <textarea
                    rows={4}
                    value={authForm.companyDescription}
                    onChange={(event) =>
                      onFormChange("companyDescription", event.target.value)
                    }
                  />
                </label>
              </>
            ) : null}

            {message ? <p className="status success">{message}</p> : null}
            {error ? <p className="status error">{error}</p> : null}

            <button
              className="primary-button"
              disabled={isSubmitting || passwordMismatch}
              type="submit"
            >
              {isSubmitting
                ? "Please wait..."
                : authMode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default AuthScreen;
