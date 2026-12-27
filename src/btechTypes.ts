export type AppSectionMode = 'gate' | 'btech';

export type BTechNavTab = 'dashboard' | 'subjects' | 'planner' | 'strategy';

export type BTechYearNumber = 1 | 2 | 3 | 4;

export type BTechUrgency = 'emergency' | 'urgent' | 'balanced' | 'full';

export interface BTechTeacher {
  name: string;
  channel: string;
  focus: string;
}

export interface BTechUnit {
  number: 1 | 2 | 3 | 4 | 5;
  title: string;
  topics: {
    id: string;
    text: string;
  }[];
}

export interface BTechExamSaverItem {
  id: string;
  text: string;
  guaranteed?: boolean;
}

export type BTechSubjectCategory = 'core' | 'elective' | 'non-credit';

export interface BTechSubject {
  id: string;
  code: string;
  name: string;
  year: BTechYearNumber;
  typicalSem: string;
  credits: number;
  category?: BTechSubjectCategory;
  electiveGroup?: string;
  teachers: BTechTeacher[];
  units: BTechUnit[];
  examSaver: BTechExamSaverItem[];
  pyqStatus: string;
}

export interface BTechYearInfo {
  year: BTechYearNumber;
  title: string;
  subtitle: string;
  note: string;
  extras: {
    label: string;
    items: string[];
  }[];
}

export interface BTechStrategyRule {
  number: number;
  title: string;
  detail: string;
}

export interface BTechDataset {
  curriculum: string;
  examPattern: {
    unitsPerSubject: number;
    externalMarks: number;
    internalMarks: number;
    externalPassMarks: number;
    overallPassMarks: number;
    sectionNote: string;
    internalNote: string;
  };
  years: BTechYearInfo[];
  subjects: BTechSubject[];
  strategyRules: BTechStrategyRule[];
}

export interface BTechPersistedState {
  version: number;
  selectedYear: BTechYearNumber;
  selectedSubjectIds: string[];
  subjectExamDates: Record<string, string>; // subjectId -> YYYY-MM-DD
  subjectQuickDays: Record<string, number>; // optional quick time-limit override when date not set
  dailyHours: number;
  completedTopicIds: Record<string, boolean>;
  completedExamSaverIds: Record<string, boolean>;
  subjectNotes: Record<string, string>;
}

export interface BTechSubjectProgress {
  subjectId: string;
  code: string;
  name: string;
  year: BTechYearNumber;
  credits: number;
  unitDone: number;
  unitTotal: number;
  unitPct: number;
  saverDone: number;
  saverTotal: number;
  saverPct: number;
  overallPct: number;
}

export interface BTechOverallProgress {
  hasSelectedSubjects: boolean;
  selectedCount: number;
  totalCredits: number;
  unitDone: number;
  unitTotal: number;
  unitPct: number;
  saverDone: number;
  saverTotal: number;
  saverPct: number;
  overallPct: number;
  bySubject: BTechSubjectProgress[];
}

export interface BTechPlanItem {
  id: string;
  kind: 'saver' | 'unit';
  unitNumber?: number;
  label: string;
  completed: boolean;
  guaranteed?: boolean;
}

export interface BTechPlanDay {
  dayNumber: number;
  dateLabel: string;
  phase: string;
  items: BTechPlanItem[];
}

export interface BTechSubjectPlan {
  subject: BTechSubject;
  daysLeft: number;
  urgency: BTechUrgency;
  urgencyLabel: string;
  urgencyAdvice: string;
  sourceLabel: string; // e.g., "Exam Date: 2027-01-12" or "Quick Limit: 3 days"
  recommendedCount: number;
  completedRecommendedCount: number;
  days: BTechPlanDay[];
  skippedUnitsNote?: string;
  isScheduleSet?: boolean;
  isPastDate?: boolean;
  isExamToday?: boolean;
  examDateLabel?: string;
}
