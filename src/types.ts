export type TopicLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';

export type TargetMode = 'qualify' | 'safe' | 'top';
export type PrepLevel = 'beginner' | 'intermediate' | 'revision';

export type NavTab = 'dashboard' | 'blueprint' | 'scheduler' | 'ga' | 'archive' | 'career';

export type BlueprintFilterChip =
  | 'all'
  | 'must8'
  | 'l1'
  | 'l2'
  | 'rising'
  | 'updated2027'
  | 'incomplete'
  | 'hideRetired';

export interface ScheduleSlot {
  date: string;
  dayLabel: string;
  shift: 'FN' | 'AN';
  time: string;
  sessions: string[];
}

export interface PaperMarkSplit {
  ga: number;
  maths?: number;
  core?: number;
  partA?: number;
  partB?: number;
  label: string;
}

export interface PaperMeta {
  code: string;
  name: string;
  category: 'Core Engineering' | 'Direct Subject' | 'Multi-Part Paper' | 'Sectional Choice';
  flagship?: boolean;
  hasVerifiedData?: boolean;
  isNew2027?: boolean;
  note?: string;
  sessions: string[];
  markSplit: PaperMarkSplit;
  subOptions?: string[];
  allowedSecondary: string[];
  archiveRange: string;
}

export interface GateMeta {
  examName: string;
  organizingInstitute: string;
  officialWebsite: string;
  tentativeResultsDate: string;
  scheduleDisclaimer: string;
  pattern: {
    durationMinutes: number;
    mode: string;
    language: string;
    totalQuestions: number;
    gaQuestions: number;
    subjectQuestions: number;
    totalMarks: number;
    questionTypes: string[];
    negativeMarking: {
      mcq1Mark: string;
      mcq2Mark: string;
      msq: string;
      nat: string;
    };
  };
  keyUpdates2027: string[];
  schedule: ScheduleSlot[];
  papers: PaperMeta[];
}

export interface TopicItem {
  id: string;
  rank: number;
  subject: string;
  title: string;
  hits: number;
  totalSets: number;
  chancePct: number;
  level: TopicLevel;
  recent8of8: boolean;
  recentLabel: string;
  momentum?: 'rising' | 'cooling';
  momentumDeltaPp?: number;
  retired?: boolean;
  inactiveWatchlist?: boolean;
  statusTag: string;
  note2027?: string;
  estHours: number;
}

export interface VerificationInfo {
  title: string;
  totalPdfs: number;
  yearSpan: string;
  totalPages: number;
  totalSizeMb: number;
  textPdfs: number;
  scannedVisualAudits: number[];
  uniqueQuestions: number;
  denominatorSets: number;
  deduplicationNote: string;
  excludedMissingYears: number[];
  gaTrackingNote: string;
  recentEraSets: string[];
}

export interface ArchiveRow {
  year: string;
  sets: string;
  extractionMode: string;
  status: 'Audited' | 'Missing';
  notes: string;
}

export interface MomentumEntry {
  rank: number;
  label: string;
  subject: string;
  recent: string;
  overallPct: number;
  deltaPp: number;
}

export interface PaperDataset {
  code: string;
  name: string;
  isVerified: boolean;
  verification: VerificationInfo;
  levelSummary?: Record<string, { label: string; range?: string; count: number; note?: string }>;
  syllabusRevision2027?: {
    headline: string;
    sections: { subject: string; change: string }[];
  };
  archiveInventory?: ArchiveRow[];
  momentum?: {
    rising: MomentumEntry[];
    cooling: MomentumEntry[];
  };
  topics: TopicItem[];
}

export interface GASectionItem {
  id: string;
  title: string;
}

export interface GASection {
  id: string;
  name: string;
  weightNote: string;
  items: GASectionItem[];
}

export interface ReasoningTopic {
  id: string;
  name: string;
  teachers: string[];
}

export interface ReasoningPart {
  part: string;
  badge: string;
  topics: ReasoningTopic[];
}

export interface GACommonData {
  marks: number;
  questions: number;
  repeatRate: string;
  disclaimer: string;
  optionalBaseReference: string;
  goldenRules: { number: string; title: string; detail: string }[];
  sections: GASection[];
  reasoningDirectory: ReasoningPart[];
}

export interface CareerExam {
  id: string;
  name: string;
  category: string;
  branch: string;
  state: string;
  frequency: string;
  minGradPct: number;
  ageNote: string;
  deskPost: boolean;
  hasPhysicalTest: boolean;
  deskPostsNote?: string;
  syllabusPattern: string;
  overlapTrack: string;
  officialUrl: string;
}

export interface OverlapTrack {
  id: string;
  title: string;
  coreFocus: string;
  examsCovered: string;
}

export interface CareerData {
  packLabel: string;
  note: string;
  exams: CareerExam[];
  overlapTracks: OverlapTrack[];
}

export interface CareerFilterPrefs {
  branchFilter: 'all' | 'CS/IT' | 'Any Graduate';
  stateFilter: 'all' | 'All India' | 'Uttar Pradesh';
  deskPostsOnly: boolean;
  minGradPct: number;
  userAge: number;
  category: 'UR' | 'OBC' | 'SC/ST' | 'PwD';
}

export interface SyllabusMicroItem {
  id: string;
  text: string;
  tag?: string;
}

export interface SyllabusUnit {
  id: string;
  name: string;
  items: SyllabusMicroItem[];
}

export interface SubjectTeacher {
  name: string;
  channel: string;
  focus: string;
}

export interface SyllabusSection {
  id: string;
  number: number;
  title: string;
  status2027: 'unchanged' | 'rewritten' | 'updated' | 'trimmed';
  markNote: string;
  weightageMarks?: number;
  weightageRange?: string;
  changeSummary?: string;
  removedItems?: string[];
  teachers?: SubjectTeacher[];
  units: SyllabusUnit[];
}

export interface OfficialSyllabusData {
  code: string;
  exam: string;
  organizingInstitute: string;
  sourceUrl: string;
  note: string;
  sections: SyllabusSection[];
}

export interface PersistedState {
  version: number;
  primaryBranch: string;
  secondaryBranch: string;
  selectedShiftDate: string; // YYYY-MM-DD
  dailyHours: number;
  targetMode: TargetMode;
  prepLevel: PrepLevel;
  showRetiredInPlan: boolean;
  completedTopicIds: Record<string, boolean>;
  completedSyllabusIds: Record<string, boolean>;
  completedGaIds: Record<string, boolean>;
  topicNotes: Record<string, string>;
  syllabusNotes: Record<string, string>;
  bookmarkedTopicIds: Record<string, boolean>;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  careerFilters: CareerFilterPrefs;
  customBranchData: Record<string, PaperDataset>;
}

export type TimeBucket = 'emergency' | 'short' | 'medium' | 'long';

export interface StudyDayBlock {
  dayNumber: number;
  dateLabel: string;
  phase: string;
  allocatedHours: number;
  items: {
    id: string;
    label: string;
    sublabel: string;
    hours: number;
    kind: 'ga' | 'topic' | 'mock' | 'revision';
    completed: boolean;
    level?: TopicLevel;
    recent8of8?: boolean;
  }[];
}

export interface GeneratedSchedule {
  daysLeft: number;
  totalAvailableHours: number;
  bucket: TimeBucket;
  bucketLabel: string;
  bucketDescription: string;
  selectedTopicCount: number;
  totalWorkHours: number;
  remainingWorkHours: number;
  projectedCoveragePct: number;
  days: StudyDayBlock[];
  excludedCount: number;
}
