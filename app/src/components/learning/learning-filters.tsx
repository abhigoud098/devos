"use client";

import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLearningStore } from "@/stores/learning-store";
import { useWorkspaceDraft } from "@/hooks/use-workspace-draft";
import { useLearningTopics } from "@/lib/query/learning";

export function LearningFilters() {
  const {
    search,
    statusFilter,
    technologyFilter,
    setSearch,
    setStatusFilter,
    setTechnologyFilter,
    openCreateDialog,
  } = useLearningStore();

  useWorkspaceDraft("learning-filters", true, { search, statusFilter, technologyFilter }, (saved) => {
    setSearch(saved.search);
    setStatusFilter(saved.statusFilter);
    setTechnologyFilter(saved.technologyFilter);
  });

  const topics = useLearningTopics() ?? [];
  const technologies = Array.from(new Set(topics.map((topic) => topic.technology))).sort();

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative flex-1 min-w-[180px] w-full sm:w-auto">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-faint" />
        <Input
          placeholder="Search technology, topic, subtopic…"
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
        <SelectTrigger className="w-full sm:w-40 flex-1 sm:flex-initial">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All statuses</SelectItem>
          <SelectItem value="not-started">Not started</SelectItem>
          <SelectItem value="in-progress">In progress</SelectItem>
          <SelectItem value="completed">Completed</SelectItem>
          <SelectItem value="revising">Revising</SelectItem>
        </SelectContent>
      </Select>

      <Select value={technologyFilter} onValueChange={setTechnologyFilter}>
        <SelectTrigger className="w-full sm:w-44 flex-1 sm:flex-initial">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All technologies</SelectItem>
          {technologies.map((t) => (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button onClick={openCreateDialog} className="w-full sm:w-auto sm:ml-auto">
        <Plus className="h-4 w-4" />
        Add topic
      </Button>
    </div>
  );
}
