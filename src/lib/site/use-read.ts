"use client";

import { useEffect, useState } from "react";
import { readApi } from "./api";

type Snapshot<T> = { path: string; revision: number; data?: T; error?: string };
export function useRead<T>(path: string | null) {
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T>>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    readApi<T>(path, { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setSnapshot({ path, revision, data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSnapshot({ path, revision, error: error instanceof Error ? error.message : "Unable to load this view." });
    });
    return () => controller.abort();
  }, [path, revision]);
  const result = snapshot?.path === path ? snapshot : undefined;
  return { data: result?.data, error: result?.error, loading: Boolean(path && result?.revision !== revision), reload: () => setRevision((n) => n + 1) };
}
