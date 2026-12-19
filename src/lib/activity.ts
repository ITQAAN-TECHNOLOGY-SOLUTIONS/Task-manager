import { db } from "@/lib/db";

export type ActivityAction =
  | "CREATED"
  | "STATUS_CHANGED"
  | "ASSIGNED"
  | "UPDATED"
  | "COMMENTED";

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

/**
 * Records one entry in a task's history. Never throws: a failed log entry
 * must not make the actual task change fail.
 */
export async function logTaskActivity(entry: {
  taskId: string;
  userId?: string | null;
  action: ActivityAction;
  message: string;
}) {
  try {
    await db.taskActivity.create({
      data: {
        taskId: entry.taskId,
        userId: entry.userId ?? null,
        action: entry.action,
        message: entry.message,
      },
    });
  } catch (error) {
    console.error("Failed to log task activity", error);
  }
}

export function formatActivityDate(date: Date | null | undefined) {
  if (!date) return "none";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Keeps startedAt / completedAt in step with a status change.
 * - moving to IN_PROGRESS stamps startedAt (first time only)
 * - moving to COMPLETED stamps completedAt (and startedAt if it was skipped)
 * - moving away from COMPLETED clears completedAt
 */
export function statusTimestamps(
  previous: { status: string; startedAt: Date | null } | null,
  nextStatus: string,
  now = new Date(),
) {
  const data: { startedAt?: Date; completedAt?: Date | null } = {};
  if (previous?.status === nextStatus) return data;

  if ((nextStatus === "IN_PROGRESS" || nextStatus === "COMPLETED") && !previous?.startedAt) {
    data.startedAt = now;
  }
  if (nextStatus === "COMPLETED") data.completedAt = now;
  else if (previous?.status === "COMPLETED") data.completedAt = null;

  return data;
}
