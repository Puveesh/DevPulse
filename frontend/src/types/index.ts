export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';

export interface User {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  bio?: string | null;
  profileImage?: string | null;
  professionalTitle?: string | null;
  experienceLevel?: string | null;
  programmingLanguages?: string | null;
  technologies?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  currentFocus?: string | null;
  timezone?: string | null;
  dateFormat?: string | null;
  timeFormat?: string | null;
  weekStartDay?: string | null;
  theme?: string | null;
  accountStatus?: string | null;
  authMethod?: string | null;
  databaseInfo?: string | null;
  dataIsolation?: string | null;
  hasPassword?: boolean;
  googleLinked?: boolean;
  googleEmail?: string | null;
}

export interface GoogleLinkStatus {
  linked: boolean;
  googleEmail: string | null;
  hasPassword: boolean;
}

export interface UpdateProfilePayload {
  displayName: string;
  bio?: string | null;
  professionalTitle?: string | null;
  experienceLevel?: string | null;
  programmingLanguages?: string | null;
  technologies?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  currentFocus?: string | null;
}

export interface UpdatePreferencesPayload {
  timezone?: string | null;
  dateFormat?: string | null;
  timeFormat?: string | null;
  weekStartDay?: string | null;
  theme?: string | null;
}

export interface AuthResponseData {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface FieldError {
  field: string;
  message: string;
  rejectedValue?: unknown;
}

export interface ApiErrorResponse {
  success: boolean;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: FieldError[];
  timestamp: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  repositoryUrl: string | null;
  techStack: string | null;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  lastActivity?: string | null;
  githubRepoId?: number | null;
  githubNodeId?: string | null;
  githubRepoOwner?: string | null;
  githubRepoName?: string | null;
  githubRepoFullName?: string | null;
  githubDefaultBranch?: string | null;
  githubVisibility?: string | null;
}

export interface CreateProjectPayload {
  name: string;
  description?: string;
  repositoryUrl?: string;
  techStack?: string;
  status?: ProjectStatus;
  githubRepoId?: number;
}

export interface UpdateProjectPayload {
  name?: string;
  description?: string;
  repositoryUrl?: string;
  techStack?: string;
  status?: ProjectStatus;
  githubRepoId?: number;
  unlinkGithub?: boolean;
}

export interface GitHubConnectResponse {
  authorizationUrl: string;
  state: string;
  sessionId: string;
}

export interface GitHubConnectionStatus {
  connected: boolean;
  configured: boolean;
  status: 'CONNECTED' | 'REVOKED' | 'DISCONNECTED' | string;
  githubUserId: number | null;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  scope: string | null;
  connectedAt: string | null;
  publicReposCount: number;
  privateReposCount: number;
  totalReposCount: number;
}

export interface GitHubRepo {
  id: number;
  nodeId: string | null;
  name: string;
  fullName: string;
  owner: string;
  ownerAvatarUrl: string | null;
  description: string | null;
  isPrivate: boolean;
  visibility: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  defaultBranch: string;
  htmlUrl: string;
  createdAt: string | null;
  updatedAt: string | null;
  alreadyLinkedToProject: boolean;
  linkedProjectId: string | null;
  linkedProjectName: string | null;
}

export interface GitHubRepositoriesPage {
  repositories: GitHubRepo[];
  languages: string[];
  totalCount: number;
  publicCount: number;
  privateCount: number;
  page: number;
  size: number;
  hasMore: boolean;
}

export interface GitHubReadme {
  name: string;
  path: string;
  content: string;
  htmlUrl: string | null;
}

export interface GitHubRepoDetails {
  repository: GitHubRepo;
  readme: GitHubReadme | null;
}

export interface GitHubBranch {
  name: string;
  isDefault: boolean;
  isProtected: boolean;
}

export interface GitHubTreeItem {
  name: string;
  path: string;
  type: 'dir' | 'file' | string;
  size: number;
  sha: string;
  htmlUrl: string | null;
  downloadUrl: string | null;
}

export interface GitHubContents {
  path: string;
  branch: string;
  emptyRepository: boolean;
  items: GitHubTreeItem[];
}

export interface GitHubFileContent {
  name: string;
  path: string;
  branch: string;
  size: number;
  sha: string;
  encoding: string;
  content: string;
  binary: boolean;
  truncated: boolean;
  htmlUrl: string | null;
  downloadUrl: string | null;
}

export interface GitHubCommit {
  sha: string;
  shortSha: string;
  title: string;
  message: string;
  authorName: string;
  authorLogin: string | null;
  authorAvatarUrl: string | null;
  committedAt: string | null;
  htmlUrl: string | null;
}

export interface GitHubCommitsResponse {
  branch: string;
  emptyRepository: boolean;
  page: number;
  perPage: number;
  hasMore: boolean;
  commits: GitHubCommit[];
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  title: string;
  state: 'open' | 'closed' | string;
  merged: boolean;
  draft: boolean;
  authorLogin: string | null;
  authorAvatarUrl: string | null;
  headRef: string | null;
  baseRef: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  mergedAt: string | null;
  htmlUrl: string | null;
  labels: string[];
}

export interface GitHubPullRequestsResponse {
  state: 'all' | 'open' | 'closed' | string;
  page: number;
  perPage: number;
  hasMore: boolean;
  pullRequests: GitHubPullRequest[];
}

export interface PageResponse<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export type WorkSessionStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED';

export interface PauseInterval {
  id: string;
  pausedAt: string;
  resumedAt?: string | null;
}

export interface WorkSession {
  id: string;
  userId: string;
  projectId: string;
  projectName?: string | null;
  taskId?: string | null;
  title: string;
  initialNotes?: string | null;
  sessionNotes?: string | null;
  startedAt: string;
  endedAt?: string | null;
  totalDurationSeconds?: number | null;
  status: WorkSessionStatus;
  pauseIntervals?: PauseInterval[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkSessionSearchParams {
  title?: string;
  projectId?: string;
  month?: number;
  year?: number;
  date?: string; // 'YYYY-MM-DD'
  timezone?: string;
}

export interface StartWorkSessionPayload {
  projectId: string;
  taskId?: string | null;
  title: string;
  initialNotes?: string | null;
}

export interface EndWorkSessionPayload {
  sessionNotes?: string | null;
  endedAt?: string;
}

export interface UpdateSessionNotesPayload {
  sessionNotes: string;
}

export interface ProjectDuration {
  projectId: string | null;
  projectName: string;
  durationSeconds: number;
}

export interface DailyActivity {
  date: string;
  day: string;
  durationSeconds: number;
  projects?: ProjectDuration[];
  sessionCount?: number;
}

export interface TodaySession {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  startedAt: string;
  endedAt?: string | null;
  todayWorkingSeconds: number;
  totalDurationSeconds?: number | null;
  initialNotes?: string | null;
  sessionNotes?: string | null;
}

export interface TodayAnalytics {
  date: string;
  totalDurationSeconds: number;
  sessionCount: number;
  projectCount: number;
  activeSessionId: string | null;
  activeSessionTodayWorkingSeconds: number;
  projects: ProjectDuration[];
  sessions?: TodaySession[];
}

export interface WeeklyAnalytics {
  weekStart: string;
  weekEnd: string;
  totalDurationSeconds: number;
  activeDays: number;
  mostActiveDay: string | null;
  projectCount: number;
  activeSessionId: string | null;
  activeSessionWeeklyWorkingSeconds: number;
  dailyActivity: DailyActivity[];
}

export type AnalyticsDatePreset =
  | 'LAST_7_DAYS'
  | 'LAST_30_DAYS'
  | 'LAST_90_DAYS'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'THIS_YEAR'
  | 'ALL_TIME'
  | 'CUSTOM';

export interface DateRangeInfo {
  preset: AnalyticsDatePreset;
  startDate: string;
  endDate: string;
  totalDays: number;
}

export interface ProductivityOverview {
  totalWorkingSeconds: number;
  averageDailyWorkingSeconds: number;
  averageActiveDayWorkingSeconds: number;
  totalSessions: number;
  activeDays: number;
  activeProjectCount: number;
  tasksCompleted: number;
  totalElapsedActiveSeconds: number;
}

export interface ProjectAnalytics {
  projectId: string;
  projectName: string;
  techStack?: string | null;
  status: string;
  totalWorkingSeconds: number;
  percentageOfTotalTime: number;
  sessionCount: number;
  activeDays: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  cancelledTasks: number;
  completionPercentage: number;
}

export interface TaskOverview {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  cancelledTasks: number;
  overallCompletionPercentage: number;
}

export interface ConsistencyMetrics {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  totalDays: number;
  activeDaysRatio: number;
  mostActiveWeekday: string;
  mostActiveDaySeconds: number;
  leastActiveDaySeconds: number;
  averageActiveDaySeconds: number;
  morningSeconds: number;
  afternoonSeconds: number;
  eveningSeconds: number;
  nightSeconds: number;
  mostProductiveTimeSlot: string;
}

export interface AnalyticsInsight {
  type: string;
  title: string;
  description: string;
  category: 'WORK_PATTERN' | 'PROJECT_FOCUS' | 'TASK_VELOCITY' | 'CONSISTENCY' | 'RECOMMENDATION';
  level: 'INFO' | 'SUCCESS' | 'WARNING';
}

export interface RecentActivityItem {
  id: string;
  type: 'SESSION_COMPLETED' | 'SESSION_ACTIVE' | 'TASK_COMPLETED' | 'TASK_CREATED' | 'NOTE_SAVED';
  title: string;
  description: string;
  projectId?: string | null;
  projectName: string;
  timestamp: string;
  durationSeconds?: number | null;
  status?: string | null;
}

export interface AnalyticsReport {
  dateRange: DateRangeInfo;
  overview: ProductivityOverview;
  dailyTimeline: DailyActivity[];
  projects: ProjectAnalytics[];
  tasks: TaskOverview;
  consistency: ConsistencyMetrics;
  insights: AnalyticsInsight[];
  recentActivities: RecentActivityItem[];
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface Task {
  id: string;
  userId: string;
  projectId: string;
  projectName?: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface ProjectTaskSummaryItem {
  projectId: string;
  projectName: string;
  pendingTaskCount: number;
}

export interface ProjectTaskSummaryResponse {
  projects: ProjectTaskSummaryItem[];
}

export interface DailyNote {
  id: string;
  userId: string;
  projectId: string;
  noteDate: string; // 'YYYY-MM-DD'
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyNoteSummary {
  id: string;
  projectId: string;
  noteDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveDailyNotePayload {
  noteDate?: string;
  content: string;
}



