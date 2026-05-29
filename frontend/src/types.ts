export type Role = "student" | "company" | "admin";
export type AuthMode = "login" | "register";

export type ProfileUpdate = {
  name?: string;
  usn?: string;
  year?: string;
  department?: string;
  cgpa?: number;
  skills?: string[];
  resumeURL?: string;
  companyName?: string;
  companyDescription?: string;
  designation?: string;
};

export type User = {
  id: string;
  usn: string;
  name: string;
  email: string;
  role: Role;
  status: "pending" | "approved";
  createdAt?: string;
  year: string;
  department: string;
  cgpa: number;
  skills: string[];
  resumeURL: string;
  companyName: string;
  companyDescription: string;
  designation: string;
  pendingProfileUpdate?: ProfileUpdate | null;
  pendingProfileUpdateRequestedAt?: string | null;
  profileUpdateRejectionReason?: string;
};

export type Applicant = {
  student: {
    _id: string;
    name: string;
    email: string;
    department: string;
    cgpa: number;
    skills: string[];
  };
  status: "applied" | "shortlisted" | "selected" | "rejected";
  appliedAt: string;
  interview?: InterviewDetails;
  rejectionReason?: string;
};

export type InterviewDetails = {
  scheduledAt?: string | null;
  mode?: string;
  venue?: string;
  notes?: string;
};

export type Job = {
  _id: string;
  title: string;
  description: string;
  location: string;
  packageOffered: string;
  companyName: string;
  minCGPA: number;
  eligibleBranches: string[];
  requiredSkills: string[];
  applicationDeadline?: string | null;
  deadline?: string | null;
  lastDate?: string | null;
  deadlinePassed?: boolean;
  active: boolean;
  approvalStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: string;
  applicants: Applicant[];
  alreadyApplied?: boolean;
  placementLocked?: boolean;
  eligibility?: {
    eligible: boolean;
    reasons: {
      cgpaEligible: boolean;
      branchEligible: boolean;
      skillsEligible: boolean;
      missingSkills: string[];
    };
  };
};

export type StudentApplication = {
  job: {
    _id: string;
    title: string;
    companyName: string;
    location: string;
    packageOffered: string;
    applicationDeadline?: string | null;
    deadline?: string | null;
    lastDate?: string | null;
  };
  status: "applied" | "shortlisted" | "selected" | "rejected";
  appliedAt: string;
  interview?: InterviewDetails;
  rejectionReason?: string;
};

export type Analytics = {
  pendingUsers: User[];
  pendingProfileUpdates: User[];
  pendingJobs: Job[];
  allJobs: Job[];
  allUsers: User[];
  companies: User[];
  metrics: {
    totalStudents: number;
    approvedStudents: number;
    placedStudents: number;
    totalCompanies: number;
    approvedCompanies: number;
    totalJobs: number;
    approvedJobs: number;
    pendingJobs: number;
    pendingApprovals: number;
    totalApplications: number;
  };
  departmentAnalytics: Array<{
    department: string;
    totalStudents: number;
    placedStudents: number;
    placementPercentage: number;
  }>;
  companyHiringCounts: Record<string, number>;
  studentsByDepartment: Record<
    string,
    Array<{
      id: string;
      usn: string;
      name: string;
      email: string;
      year: string;
      department: string;
      cgpa: number;
      status: "pending" | "approved";
    }>
  >;
};

export type AuthForm = {
  usn: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: Role;
  year: string;
  department: string;
  cgpa: string;
  skills: string;
  companyName: string;
  companyDescription: string;
  designation: string;
};

export type JobForm = {
  title: string;
  description: string;
  location: string;
  packageOffered: string;
  minCGPA: string;
  eligibleBranches: string;
  requiredSkills: string;
  applicationDeadline: string;
};

export type PasswordForm = {
  currentPassword: string;
  newPassword: string;
};

export type InterviewForm = {
  scheduledAt: string;
  mode: string;
  venue: string;
  notes: string;
};
