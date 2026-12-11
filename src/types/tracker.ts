export type StudentLevel = 'High School' | 'Undergraduate' | 'Both';
export type ProgramFormat = 'Residential' | 'Hybrid' | 'Remote';
export type FundingCategory = 'Paid Stipend' | 'Free' | 'Tuition / Aid';

export type ApplicationStatus =
  | 'Researching'
  | 'In Progress'
  | 'Submitted'
  | 'Interview'
  | 'Accepted'
  | 'Waitlisted'
  | 'Declined';

export type ApplicationPriority = 'Reach' | 'Target' | 'Safety';

export type EssayStatus = 'Not Started' | 'Drafting' | 'Reviewing' | 'Final';
export type RecommenderStatus = 'Not Asked' | 'Requested' | 'In Progress' | 'Submitted';

export type PlannerTaskCategory =
  | 'Recommender'
  | 'Essay'
  | 'Transcript'
  | 'Financial aid'
  | 'Milestone'
  | 'Application';

export interface DirectoryProgram {
  id: string;
  name: string;
  shortName: string;
  institution: string;
  field: string;
  level: StudentLevel;
  format: ProgramFormat;
  location: string;
  fundingCategory: FundingCategory;
  stipendOrCost: string;
  deadline: string; // YYYY-MM-DD
  programDates: string;
  selectivity: string;
  requiredMaterials: string[];
  suggestedEssays: {
    title: string;
    prompt: string;
    wordLimit: number;
  }[];
  officialUrl: string;
  description: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  category?: string;
  dueDate?: string;
}

export interface ResearchApplication {
  id: string;
  userId: string;
  directoryProgramId?: string;
  programName: string;
  institution: string;
  field: string;
  level: StudentLevel;
  format: ProgramFormat;
  location: string;
  stipendOrCost: string;
  deadline: string;
  programDates: string;
  status: ApplicationStatus;
  priority: ApplicationPriority;
  targetLabOrPI: string;
  officialUrl: string;
  notes: string;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface EssayDraft {
  id: string;
  userId: string;
  applicationId: string;
  programName: string;
  title: string;
  prompt: string;
  wordLimit: number;
  draftText: string;
  status: EssayStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Recommender {
  id: string;
  userId: string;
  name: string;
  role: string;
  institution: string;
  email: string;
  status: RecommenderStatus;
  dueDate: string;
  notes: string;
  linkedApplicationIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PlannerTask {
  id: string;
  userId: string;
  title: string;
  category: PlannerTaskCategory;
  dueDate: string; // YYYY-MM-DD
  done: boolean;
  applicationId?: string;
  programName?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  schoolName: string;
  schoolLevel: 'High School' | 'Undergraduate';
  graduationYear: string;
  gpa: string;
  location: string;
  primaryInterest: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
}

export type ActiveTab =
  | 'home'
  | 'planner'
  | 'profile'
  | 'applications'
  | 'directory'
  | 'materials';

export interface RequirementToggleOption {
  key: string;
  label: string;
  category: PlannerTaskCategory;
  enabled: boolean;
  detail?: string;
}

export interface CustomProgramFormInput {
  programName: string;
  institution: string;
  field: string;
  level: StudentLevel;
  format: ProgramFormat;
  location: string;
  stipendOrCost: string;
  deadline: string;
  programDates: string;
  priority: ApplicationPriority;
  targetLabOrPI: string;
  officialUrl: string;
  notes: string;
}
