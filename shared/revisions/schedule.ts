import { addDays, formatISO, startOfDay } from "date-fns";
import type { RevisionEntry, RevisionSource } from "./types";

const REVISION_OFFSETS_DAYS = [1, 2, 5, 7, 10, 15, 21, 30, 60, 90];

function nowISO() {
  return new Date().toISOString();
}

/**
 * Create revision item
 */

export function createRevisionEntry(
  date: string,
  offsetDays = 0,
  type: RevisionSource = "system",
  notes = "",
): RevisionEntry {
  return {
    id: crypto.randomUUID(),

    date,

    offsetDays,

    done: false,

    createdAt: nowISO(),

    source: type,

    notes,

    reviewCount: 0,
  };
}

export function buildRevisionSchedule(
  startDate: Date = new Date(),
): RevisionEntry[] {
  const anchor = startOfDay(startDate);

  return REVISION_OFFSETS_DAYS.map((offset) => {
    return createRevisionEntry(
      formatISO(addDays(anchor, offset), {
        representation: "date",
      }),

      offset,

      "system",
    );
  });
}
