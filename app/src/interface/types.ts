import type { RevisionEntry } from "@shared/revisions/types";

export type { RevisionEntry, RevisionSource } from "@shared/revisions/types";

export type LearningStatus =
  | "not-started"
  | "in-progress"
  | "completed"
  | "revising";

export type Confidence = number | "NA";

export type Difficulty = "easy" | "medium" | "hard" | "NA";

export interface Resource {
  title: string;

  url?: string;

  type?: string;
}

export interface LearningTopic {
  id: string;
  technology: string;
  topic: string;
  subtopic?: string;
  status: LearningStatus;
  confidence: Confidence;
  difficulty: Difficulty;
  hoursStudied: number;
  lastStudied?: string;
  notes?: string;
  image?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  scheduledAt?: string;
  resources: Resource[];
  interviewQuestions: string[];
  needRevision: boolean;
  revisionSchedule: RevisionEntry[];
  revisionStats?: {
    total: number;
    completed: number;
    lastRevision?: string;
    retention: number;
    totalReviews?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface LearningFormValues {
  technology: string;
  topic: string;
  subtopic?: string;
  status: LearningStatus;
  confidence: Confidence;
  difficulty: Difficulty;
  hoursStudied: number;
  notes?: string;
  image?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  needRevision: boolean;
}
