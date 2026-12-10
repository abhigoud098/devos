export type RevisionSource = "learning" | "system" | "custom" | "manual";

export interface RevisionEntry {
  id: string;

  date: string;

  done: boolean;

  doneAt?: string;

  /**
   * Number of times this revision was reviewed
   */
  reviewCount?: number;

  /**
   * Where revision was generated from
   */
  source?: RevisionSource;

  /**
   * Spaced repetition day offset
   */
  offsetDays: number;

  /**
   * When this revision item was created
   */
  createdAt?: string;

  /**
   * Optional user notes
   */
  notes?: string;
}
