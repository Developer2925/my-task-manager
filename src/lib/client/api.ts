"use client";
import useSWR, { mutate, type SWRConfiguration } from "swr";
import type { EventView, ExpenseView, Me, NotificationView, TaskView, WorkDayView } from "../types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: method !== "GET" ? { "content-type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : method !== "GET" ? "{}" : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- hard reload so the server layout re-checks the session
    if (res.status === 401 && typeof window !== "undefined") window.location.href = "/login";
    throw new ApiError(res.status, (j as { error?: string }).error ?? "Request failed");
  }
  return j as T;
}

const fetcher = <T,>(p: string) => api<T>(p);
const opts: SWRConfiguration = { revalidateOnFocus: true, dedupingInterval: 2000 };

export const useMe = () => useSWR<Me>("/api/me", fetcher, opts);
/** `poll` keeps the unread count fresh while the app is open; the page itself shares the same cached data. */
export const useNotifications = (poll = false) => useSWR<{ unread: number; items: NotificationView[] }>("/api/notifications", fetcher, poll ? { ...opts, refreshInterval: 60_000 } : opts);
export const useTasks = (q = "") => useSWR<{ tasks: TaskView[] }>(`/api/tasks${q}`, fetcher, opts);
export const useExpenses = (month: string) => useSWR<{ expenses: ExpenseView[] }>(`/api/expenses?month=${month}`, fetcher, opts);
export const useWork = (month: string) => useSWR<{ days: WorkDayView[]; prevDays: WorkDayView[] }>(`/api/work?month=${month}`, fetcher, opts);
export const useEvents = (from: string, to: string, on = true) =>
  useSWR<{ events: EventView[]; errors: { accountId: string; calendarId: string; message: string }[] }>(on ? `/api/events?from=${from}&to=${to}` : null, fetcher, opts);

/** Revalidate every cached key that starts with a prefix. */
export const refresh = (prefix: string) => mutate((k) => typeof k === "string" && k.startsWith(prefix));
