import { Priority, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isEnumValue, jsonError, jsonOk, requireAuth } from "@/lib/api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
      select: { assigneeId: true, status: true },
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
      dueDate?: Date | null;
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

      if (Object.prototype.hasOwnProperty.call(body, "projectId")) {
        data.projectId = body.projectId ? String(body.projectId) : null;
      }

      if (Object.prototype.hasOwnProperty.call(body, "assigneeId")) {
        data.assigneeId = body.assigneeId ? String(body.assigneeId) : null;
      }
    }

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
    } else if (task.status !== updated.status && updated.assigneeId === auth.user.id && (auth.user.role === "ADMIN" || auth.user.role === "MANAGER")) {
        // Option: Notify admin/manager when a team member finishes a task.
        // Wait, here team member updates it.
    }

    if (!isPrivileged && isAssignee && task.status !== updated.status) {
        // notify manager/admin in future
    }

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
