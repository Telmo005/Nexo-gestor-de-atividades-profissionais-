
export enum TaskStatus {
  TODO = 'TODO',
  DOING = 'DOING',
  DONE = 'DONE',
  REJECTED = 'REJECTED',
  BLOCKED = 'BLOCKED',
  // Legacy
  TO_RESOLVE = 'TO_RESOLVE',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING_FEEDBACK = 'WAITING_FEEDBACK',
  RESOLVED = 'RESOLVED'
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum TaskType {
  TASK = 'TASK',
  BUG = 'BUG',
  STORY = 'STORY',
  EPIC = 'EPIC',
  REQUIREMENT = 'REQUIREMENT',
  TEST_CASE = 'TEST_CASE',
  RISK = 'RISK'
}

export enum UserRole {
  PRODUCT_OWNER = 'Product Owner',
  SCRUM_MASTER = 'Scrum Master',
  DEVELOPER = 'Developer',
  QA_ENGINEER = 'QA Engineer',
  RISK_MANAGER = 'Risk Manager'
}

export enum EstimateUnit {
  HOURS = 'Hours',
  DAYS = 'Days',
  STORY_POINTS = 'Story Points'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface Estimate {
  value: number;
  unit: EstimateUnit;
  normalizedValueHours: number;
}

export interface Attachment {
  id: string;
  label: string;
  mimeType: string;
  data: string;
  size: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'status' | 'date' | 'creation' | 'edit' | 'file' | 'comment' | 'link';
  userId?: string;
}

// Spira-like Requirements Traceability
export interface Requirement {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: 'Draft' | 'Requested' | 'Approved' | 'Implemented' | 'Verified';
  parentId?: string; // Hierarchical requirements
  projectId: string;
  ownerId: string;
}

// Spira-like Test Management
export interface TestStepResult {
  stepIndex: number;
  status: 'Pass' | 'Fail';
  comment?: string;
}

export interface TestRun {
  id: string;
  testCaseId: string;
  projectId: string;
  testerId: string;
  timestamp: number;
  status: 'Pass' | 'Fail' | 'Blocked';
  stepResults: TestStepResult[];
  notes?: string;
  evidence: Attachment[];
}

export interface TestCase {
  id: string;
  title: string;
  description: string;
  steps: string[];
  expectedResult: string;
  linkedRequirementId?: string; // Traceability
  status: 'Draft' | 'Ready' | 'Obsolete';
  lastRunStatus?: 'Pass' | 'Fail' | 'Not Run' | 'Blocked';
  projectId?: string;
  lastRunId?: string; // Link to the latest execution
  history: HistoryEntry[];
  ownerId?: string;
}

// Spira-like Risk Management
export interface Risk {
  id: string;
  title: string;
  description: string;
  probability: 1 | 2 | 3 | 4 | 5; // 1-5
  impact: 1 | 2 | 3 | 4 | 5; // 1-5
  score: number; // probability * impact
  mitigationPlan: string;
  status: 'Open' | 'Mitigated' | 'Closed' | 'Occurred';
  projectId?: string;
  ownerId?: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  createdAt: number;
  startDate?: string;
  endDate?: string;
  estimate?: Estimate;
  ownerId?: string;
  assigneeId?: string;
  tags: string[];

  // Traceability & ALM
  requirementId?: string;
  testCaseId?: string;
  riskId?: string;

  // Legacy fields for compatibility
  assignee?: string;
  owner?: string;
  areaManager?: string;
  stakeholders?: string[];

  attachments: Attachment[];

  history: HistoryEntry[];
  subtasks: SubTask[];
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  assigneeId?: string;
  testCaseId?: string;
}

export interface CommandStep {
  id: string;
  command: string;
  description: string;
}

export interface CommandNote {
  id: string;
  command: string;
  description: string;
  category: string;
  createdAt: number;
  authorId?: string;
  attachments: Attachment[];
  steps?: CommandStep[];
}

export interface AIInsight {
  summary: string;
  suggestions: string[];
  priorityAdvice: string;
}


export interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  color: string;
  createdAt: number;
  ownerId?: string;
  members: string[]; // User IDs
}

export interface Comment {
  id: string;
  taskId: string;
  subTaskId?: string;
  authorId: string;
  authorName?: string; // Enhanced display
  text: string;
  timestamp: number;
}


export interface Alert {
  id: string;
  userId: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

export type AppView =
  | 'dashboard'
  | 'backlog'
  | 'kanban'
  | 'timeline'
  | 'commands'
  | 'projects'
  | 'alerts'
  | 'profile'
  | 'requirements' // Spira
  | 'test-center'  // Spira/Jira Test
  | 'risk-register' // Spira
  | 'reporting'    // Jira/Spira Reports
  | 'osticket';     // osTicket Integration
