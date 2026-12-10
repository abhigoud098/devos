import { api } from "@/pages/api/api-client";
import type { LearningFormValues, LearningTopic, RevisionEntry } from "@/interface/types";

type StoredTopic = Omit<LearningTopic,
  "confidence" | "subtopic" | "lastStudied" | "notes" | "image" |
  "scheduledDate" | "scheduledTime" | "scheduledAt" | "resources" |
  "interviewQuestions" | "revisionSchedule"
> & {
  confidence: string;
  subtopic: string | null;
  lastStudied: string | null;
  notes: string | null;
  image: string | null;
  scheduledDate: string | null;
  scheduledTime: string | null;
  scheduledAt: string | null;
  resources: LearningTopic["resources"] | null;
  interviewQuestions: string[] | null;
  revisionSchedule: (Omit<RevisionEntry, "doneAt" | "notes"> & {
    doneAt: string | null;
    notes: string | null;
  })[];
};

export async function listTopics(signal?: AbortSignal): Promise<LearningTopic[]> {
  const { data, error } = await api.learning.list(signal);
  if (!data) throw new Error(error || "Could not load learning topics.");

  return data.topics.map((topic: StoredTopic) => {
    const revisionSchedule = topic.revisionSchedule.map((entry) => ({
      ...entry,
      doneAt: entry.doneAt ?? undefined,
      notes: entry.notes ?? undefined,
    }));
    const completed = revisionSchedule.filter((entry) => entry.done).length;
    const total = revisionSchedule.length;

    return {
      ...topic,
      confidence: topic.confidence === "NA" ? "NA" : Number(topic.confidence) || 3,
      subtopic: topic.subtopic ?? undefined,
      lastStudied: topic.lastStudied ?? undefined,
      notes: topic.notes ?? undefined,
      image: topic.image ?? undefined,
      scheduledDate: topic.scheduledDate ?? undefined,
      scheduledTime: topic.scheduledTime ?? undefined,
      scheduledAt: topic.scheduledAt ?? undefined,
      resources: topic.resources ?? [],
      interviewQuestions: topic.interviewQuestions ?? [],
      revisionSchedule,
      revisionStats: {
        total,
        completed,
        retention: total ? Math.round((completed / total) * 100) : 0,
        lastRevision: revisionSchedule.flatMap((entry) => entry.doneAt ?? []).sort().at(-1),
        totalReviews: revisionSchedule.reduce((sum, entry) => sum + (entry.reviewCount ?? 0), 0),
      },
    };
  });
}

async function save<T>(request: Promise<{ data?: T; error?: string }>): Promise<T> {
  const { data, error } = await request;
  if (!data) throw new Error(error || "Could not save learning changes.");
  return data;
}

export async function createTopic(values: LearningFormValues): Promise<string> {
  const { topic } = await save(api.learning.create(values));
  return topic.id;
}

export async function updateTopic(id: string, values: Partial<LearningFormValues>) {
  await save(api.learning.update(id, values));
}

export async function deleteTopic(id: string) {
  await save(api.learning.delete(id));
}

export async function markRevisionDone(topicId: string, revisionDate: string) {
  await save(api.learning.markRevisionDone(topicId, revisionDate));
}

export async function addCustomRevision(topicId: string, revision: RevisionEntry) {
  await save(api.learning.addRevision(topicId, revision));
}
