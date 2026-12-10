"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { listTopics } from "@/services/learning-repo";

const learningTopicsKey = ["learning", "topics"] as const;

export function useLearningTopicsQuery() {
  return useQuery({
    queryKey: learningTopicsKey,
    queryFn: ({ signal }) => listTopics(signal),
  });
}

export function useLearningTopics() {
  return useLearningTopicsQuery().data;
}

export function useLearningMutation<Variables, Result>(
  mutationFn: (variables: Variables) => Promise<Result>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: () => toast.loading("Saving learning changes…"),
    onSuccess: async (_result, _variables, notice) => {
      toast.success(successMessage, { id: notice });
      await queryClient.invalidateQueries({ queryKey: learningTopicsKey });
    },
    onError: (error, _variables, notice) => toast.error(error.message, { id: notice }),
  });
}
