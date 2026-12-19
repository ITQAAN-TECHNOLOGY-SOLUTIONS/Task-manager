// Date helpers shared by the task and activity screens (browser-side).

type DateInput = string | Date | null | undefined;

/** "Dec 19, 2026, 3:45 PM" — or the fallback when there is no date. */
export function formatDateTime(value: DateInput, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Value for an <input type="datetime-local"> in the viewer's own timezone. */
export function toDateTimeInput(value: DateInput) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Turns a datetime-local value into an ISO string for the API (null when empty). */
export function dateTimeInputToIso(value: FormDataEntryValue | null) {
  if (!value || typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** "2d 4h", "3h 20m", "15m" between two dates. */
export function formatDuration(from: DateInput, to: DateInput) {
  if (!from || !to) return null;
  const minutes = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours) return mins ? `${hours}h ${mins}m` : `${hours}h`;
  return `${mins}m`;
}

export function timeAgo(value: string | Date) {
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDateTime(value);
}

export type DeadlineState = "completed_on_time" | "completed_late" | "overdue" | "due" | "none";

export function deadlineState(task: { status: string; dueDate?: string | null; completedAt?: string | null }): DeadlineState {
  if (task.status === "COMPLETED") {
    if (task.dueDate && task.completedAt && new Date(task.completedAt) > new Date(task.dueDate)) return "completed_late";
    return "completed_on_time";
  }
  if (!task.dueDate) return "none";
  return new Date(task.dueDate) < new Date() ? "overdue" : "due";
}
