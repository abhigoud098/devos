"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useLearningTopics } from "@/lib/query/learning";
import { getTopicNotifications, triggerAppOpenBrowserNotification } from "@/services/notifications";

export function StudyReminderToast() {
  const router = useRouter();
  const userId = useAuth().user?.id;
  const topics = useLearningTopics();
  const shown = useRef(false);
  const toastId = `study-reminder:${userId}`;

  useEffect(() => () => {
    shown.current = false;
    toast.dismiss(toastId);
  }, [toastId]);

  useEffect(() => {
    if (!userId || !topics?.length || shown.current) return;

    const { dueToday, overdue } = getTopicNotifications(topics);
    const count = dueToday.length + overdue.length;
    const first = overdue[0] ?? dueToday[0];
    if (!first) return;

    shown.current = true;
    const description = [
      dueToday.length ? `${dueToday.length} due today` : "",
      overdue.length ? `${overdue.length} overdue` : "",
    ].filter(Boolean).join(" · ");

    toast.info(count === 1 ? first.title : `${count} study tasks need attention`, {
      id: toastId,
      description,
      duration: 10000,
      action: {
        label: "View tasks",
        onClick: () => void router.push("/notifications"),
      },
      cancel: {
        label: "Start topic",
        onClick: () => void router.push({ pathname: "/learning", query: { highlight: first.topicId } }),
      },
    });

    triggerAppOpenBrowserNotification(dueToday);
  }, [router, toastId, topics, userId]);

  return null;
}
