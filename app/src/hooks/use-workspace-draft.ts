import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getSession } from "@/services/auth-session";
import { readWorkspaceValue, saveWorkspaceValue } from "@/services/workspace";

export function useWorkspaceDraft<T extends object>(
  key: string,
  enabled: boolean,
  value: T,
  hydrate: (saved: T) => void,
) {
  const serialized = JSON.stringify(value);
  const latest = useRef(serialized);
  const apply = useRef(hydrate);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const last = useRef<string | undefined>(undefined);
  const pending = useRef<{ serialized: string; userId: string } | undefined>(undefined);
  const ready = useRef(false);
  const [loaded, setLoaded] = useState(false);
  latest.current = serialized;
  apply.current = hydrate;

  useEffect(() => {
    ready.current = false;
    setLoaded(false);
    if (!enabled) return;
    const initial = latest.current;
    let active = true;

    if (pending.current) {
      clearTimeout(timer.current);
      timer.current = undefined;
      const queued = pending.current;
      pending.current = undefined;
      void saveWorkspaceValue(key, JSON.parse(queued.serialized), queued.userId);
    }

    void readWorkspaceValue<T>(key).then((saved) => {
      if (!active) return;
      last.current = saved ? JSON.stringify(saved) : initial;
      if (saved && latest.current === initial) apply.current(saved);
      ready.current = true;
      setLoaded(true);
    }).catch(() => {
      if (!active) return;
      last.current = initial;
      ready.current = true;
      setLoaded(true);
      toast.error("Could not load the saved draft.", { id: key });
    });

    return () => { active = false; };
  }, [enabled, key]);

  useEffect(() => {
    const userId = getSession()?.user.id;
    if (!enabled || !loaded || !ready.current || !userId) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    pending.current = undefined;
    if (serialized === last.current) return;
    pending.current = { serialized, userId };
    timer.current = setTimeout(() => {
      timer.current = undefined;
      pending.current = undefined;
      last.current = serialized;
      void saveWorkspaceValue(key, JSON.parse(serialized), userId);
    }, 250);
  }, [enabled, key, loaded, serialized]);

  return {
    clearDraft() {
      ready.current = false;
      clearTimeout(timer.current);
      timer.current = undefined;
      pending.current = undefined;
      last.current = undefined;
      return saveWorkspaceValue(key, null);
    },
  };
}
