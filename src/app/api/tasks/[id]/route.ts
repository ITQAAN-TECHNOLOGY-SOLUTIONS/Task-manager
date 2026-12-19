import { Priority, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isEnumValue, jsonError, jsonOk, requireAuth } from "@/lib/api";
import { formatActivityDate, logTaskActivity, STATUS_LABELS, statusTimestamps } from "@/lib/activity";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type TaskSnapshot = {
  title: string;
  description: string | null;
  priority: string;
  status: string;
  startDate: Date | null;
  dueDate: Date | null;
  projectId: string | null;
  assigneeId: string | null;
  project: { name: string } | null;
  assignee: { name: string } | null;
};

function sameTime(a: Date | null, b: Date | null) {
  return (a?.getTime() ?? null) === (b?.getTime() ?? null);
}

/** Writes one history entry for each thing that changed. */
async function logTaskChanges(taskId: string, userId: string, before: TaskSnapshot, after: TaskSnapshot) {
  const entries: { action: "STATUS_CHANGED" | "ASSIGNED" | "UPDATED"; message: string }[] = [];

  if (before.status !== after.status) {
    entries.push({
      action: "STATUS_CHANGED",
      message: `changed status from ${STATUS_LABELS[before.status] ?? before.status} to ${STATUS_LABELS[after.status] ?? after.status}`,
    });
  }
  if (before.assigneeId !== after.assigneeId) {
    entries.push({
      action: "ASSIGNED",
      message: after.assignee
        ? `assigned the task to ${after.assignee.name}${before.assignee ? ` (was ${before.assignee.name})` : ""}`
        : `unassigned ${before.assignee?.name ?? "the task"}`,
    });
  }
  if (!sameTime(before.startDate, after.startDate)) {
    entries.push({
      action: "UPDATED",
      message: `changed the start date from ${formatActivityDate(before.startDate)} to ${formatActivityDate(after.startDate)}`,
    });
  }
  if (!sameTime(before.dueDate, after.dueDate)) {
    entries.push({
      action: "UPDATED",
      message: `changed the deadline from ${formatActivityDate(before.dueDate)} to ${formatActivityDate(after.dueDate)}`,
    });
  }
  if (before.priority !== after.priority) {
    entries.push({ action: "UPDATED", message: `changed priority from ${before.priority} to ${after.priority}` });
  }
  if (before.projectId !== after.projectId) {
    entries.push({
      action: "UPDATED",
      message: after.project ? `moved the task to project "${after.project.name}"` : "removed the task from its project",
    });
  }
  if (before.title !== after.title) {
    entries.push({ action: "UPDATED", message: `renamed the task from "${before.title}" to "${after.title}"` });
  }
  if ((before.description ?? "") !== (after.description ?? "")) {
    entries.push({ action: "UPDATED", message: "updated the description" });
  }

  for (const entry of entries) {
    await logTaskActivity({ taskId, userId, ...entry });
  }
}

function parseDate(value: unknown) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;

    const task = await db.task.findUnique({
      where: { id },
      include: {
        project: true,
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!task) return jsonError("Task not found", 404);

    return jsonOk({ data: task });
  } catch (error) {
    console.error("GET /api/tasks/[id] error", error);
    return jsonError("Failed to fetch task", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;
    const body = await request.json();

    if (body?.priority && !isEnumValue(Priority, body.priority)) {
      return jsonError("Invalid priority value", 400);
    }

    if (body?.status && !isEnumValue(Status, body.status)) {
      return jsonError("Invalid status value", 400);
    }

    if (Object.prototype.hasOwnProperty.call(body, "projectId") && body.projectId) {
      const project = await db.project.findUnique({
        where: { id: String(body.projectId) },
        select: { id: true },
      });

      if (!project) return jsonError("Invalid projectId", 400);
    }

    if (Object.prototype.hasOwnProperty.call(body, "assigneeId") && body.assigneeId) {
      const assignee = await db.user.findUnique({
        where: { id: String(body.assigneeId) },
        select: { id: true },
      });

      if (!assignee) return jsonError("Invalid assigneeId", 400);
    }

    const task = await db.task.findUnique({
      where: { id: String(id) },
      select: {
        title: true,
        description: true,
        priority: true,
        assigneeId: true,
        projectId: true,
        status: true,
        startDate: true,
        dueDate: true,
        startedAt: true,
        assignee: { select: { name: true } },
        project: { select: { name: true } },
      },
    });

    if (!task) return jsonError("Task not found", 404);

    const isAssignee = task.assigneeId === auth.user.id;
    const isPrivileged = auth.user.role === "ADMIN" || auth.user.role === "MANAGER";

    if (!isPrivileged && !isAssignee) {
      return jsonError("Forbidden. You can only update tasks assigned to you.", 403);
    }

    const data: {
      title?: string;
      description?: string | null;
      priority?: (typeof Priority)[keyof typeof Priority];
      status?: (typeof Status)[keyof typeof Status];
      startDate?: Date | null;
      dueDate?: Date | null;
      startedAt?: Date;
      completedAt?: Date | null;
      projectId?: string | null;
      assigneeId?: string | null;
    } = {};

    // If only assignee (not admin/manager), they can ONLY update the status
    if (!isPrivileged && isAssignee) {
      if (body?.status) data.status = body.status;
      // Ignore other fields
    } else {
      // Admin/Manager can update everything
      if (body?.title) data.title = String(body.title).trim();
      if (Object.prototype.hasOwnProperty.call(body, "description")) {
        data.description = body.description ? String(body.description).trim() : null;
      }
      if (body?.priority) data.priority = body.priority;
      if (body?.status) data.status = body.status;

      if (Object.prototype.hasOwnProperty.call(body, "dueDate")) {
        if (!body.dueDate) {
          data.dueDate = null;
        } else {
          const dueDate = parseDate(body.dueDate);
          if (!dueDate) return jsonError("Invalid dueDate", 400);
          data.dueDate = dueDate;
        }
      }

      if (Object.prototype.hasOwnProperty.call(body, "startDate")) {
        if (!body.startDate) {
          data.startDate = null;
        } else {
          const startDate = parseDate(body.startDate);
          if (!startDate) return jsonError("Invalid startDate", 400);
          data.startDate = startDate;
        }
      }

      const nextStart = data.startDate !== undefined ? data.startDate : task.startDate;
      const nextDue = data.dueDate !== undefined ? data.dueDate : task.dueDate;
      if (nextStart && nextDue && nextStart > nextDue) {
        return jsonError("Start date cannot be after the deadline", 400);
      }

      if (Object.prototype.hasOwnProperty.call(body, "projectId")) {
        data.projectId = body.projectId ? String(body.projectId) : null;
      }

      if (Object.prototype.hasOwnProperty.call(body, "assigneeId")) {
        data.assigneeId = body.assigneeId ? String(body.assigneeId) : null;
      }
    }

    if (data.status) Object.assign(data, statusTimestamps(task, data.status));

    const updated = await db.task.update({
      where: { id },
      data,
      include: {
        project: true,
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (task.assigneeId !== updated.assigneeId && updated.assigneeId) {
        await db.notification.create({
            data: {
                userId: updated.assigneeId,
                title: "Task Assigned to You",
                message: `You were assigned to task "${updated.title}".`,
                link: `/tasks?selected=${updated.id}`,
            },
        });
    }

    await logTaskChanges(id, auth.user.id, task, updated);

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error", error);
    return jsonError("Failed to update task", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;

    if (auth.user.role !== "ADMIN") {
      return jsonError("Forbidden. Only ADMIN can delete tasks.", 403);
    }

    await db.task.delete({ where: { id } });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error", error);
    return jsonError("Failed to delete task", 500);
  }
}
