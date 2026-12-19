import { Priority, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isEnumValue, jsonError, jsonOk, requireAuth } from "@/lib/api";
import { sendMail } from "@/lib/mail";
import { logTaskActivity, STATUS_LABELS, statusTimestamps } from "@/lib/activity";

function parseDate(value: unknown) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const status = searchParams.get("status")?.trim();
    const priority = searchParams.get("priority")?.trim();
    const projectId = searchParams.get("projectId")?.trim();
    const assigneeId = searchParams.get("assigneeId")?.trim();
    const dueFrom = parseDate(searchParams.get("dueFrom"));
    const dueTo = parseDate(searchParams.get("dueTo"));
    const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const requestedPageSize = Number.parseInt(searchParams.get("pageSize") || "10", 10);
    const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const pageSize = Number.isFinite(requestedPageSize)
      ? Math.min(100, Math.max(1, requestedPageSize))
      : 10;

    if (status && !isEnumValue(Status, status)) {
      return jsonError("Invalid status value", 400);
    }

    if (priority && !isEnumValue(Priority, priority)) {
      return jsonError("Invalid priority value", 400);
    }

    const normalizedStatus = status as (typeof Status)[keyof typeof Status] | undefined;
    const normalizedPriority = priority as (typeof Priority)[keyof typeof Priority] | undefined;

    const where = {
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { description: { contains: q } },
              ],
            }
          : {}),
        ...(normalizedStatus ? { status: normalizedStatus } : {}),
        ...(normalizedPriority ? { priority: normalizedPriority } : {}),
        ...(projectId === "none" ? { projectId: null } : projectId ? { projectId } : {}),
        ...(auth.user.role === "TEAM_MEMBER"
          ? { assigneeId: auth.user.id }
          : assigneeId === "none"
            ? { assigneeId: null }
            : assigneeId
              ? { assigneeId }
              : {}),
        ...(dueFrom || dueTo
          ? {
              dueDate: {
                ...(dueFrom ? { gte: dueFrom } : {}),
                ...(dueTo ? { lte: dueTo } : {}),
              },
            }
          : {}),
    };

    const total = await db.task.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, totalPages);

    const tasks = await db.task.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }, { title: "asc" }],
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    });

    return jsonOk({
      data: tasks,
      pagination: {
        page: currentPage,
        pageSize,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("GET /api/tasks error", error);
    return jsonError("Failed to fetch tasks", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const body = await request.json();

    const title = body?.title?.trim();
    const description = body?.description?.trim();
    const projectId = body?.projectId?.trim();
    const assigneeId = body?.assigneeId?.trim();
    const priority = body?.priority ?? Priority.MEDIUM;
    const status = body?.status ?? Status.PENDING;
    const dueDate = body?.dueDate ? parseDate(body.dueDate) : null;
    const startDate = body?.startDate ? parseDate(body.startDate) : null;

    if (!title) {
      return jsonError("title is required", 400);
    }

    if (!isEnumValue(Priority, priority)) {
      return jsonError("Invalid priority value", 400);
    }

    if (!isEnumValue(Status, status)) {
      return jsonError("Invalid status value", 400);
    }

    if (body?.dueDate && !dueDate) {
      return jsonError("Invalid dueDate", 400);
    }

    if (body?.startDate && !startDate) {
      return jsonError("Invalid startDate", 400);
    }

    if (startDate && dueDate && startDate > dueDate) {
      return jsonError("Start date cannot be after the deadline", 400);
    }

    if (projectId) {
        const project = await db.project.findUnique({
        where: { id: projectId },
        select: { id: true },
        });

        if (!project) {
        return jsonError("Invalid projectId", 400);
        }
    }

    if (assigneeId) {
      const assignee = await db.user.findUnique({
        where: { id: assigneeId },
        select: { id: true },
      });

      if (!assignee) {
        return jsonError("Invalid assigneeId", 400);
      }
    }

    const task = await db.task.create({
      data: {
        title,
        description,
        projectId: projectId || null,
        assigneeId: assigneeId ?? null,
        priority,
        status,
        startDate,
        dueDate,
        ...statusTimestamps(null, status),
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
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

    await logTaskActivity({
      taskId: task.id,
      userId: auth.user.id,
      action: "CREATED",
      message: `created the task with status ${STATUS_LABELS[task.status] ?? task.status}${task.project ? ` in project "${task.project.name}"` : ""}`,
    });

    if (task.assignee) {
      await logTaskActivity({
        taskId: task.id,
        userId: auth.user.id,
        action: "ASSIGNED",
        message: `assigned the task to ${task.assignee.name}`,
      });
    }

    if (task.assigneeId) {
        await db.notification.create({
            data: {
                userId: task.assigneeId,
                title: "New Task Assigned",
                message: `You were assigned to a new task "${task.title}".`,
                link: `/tasks?selected=${task.id}`,
            },
        });
    }

    if (task.assignee?.email) {
      // Fire-and-forget email sending to avoid blocking the API response
      sendMail({
        to: task.assignee.email,
        subject: "Shaqo Cusub oo laguugu soo dhiibay - Task Manager",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h1 style="color: #333; text-align: center;">Shaqo Cusub</h1>
            <p>Haye ${task.assignee.name || "Sxb"},</p>
            <p>Waxaa laguugu soo assign-gareeyay shaqo cusub oo nidaamka ku jirta:</p>
            <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p><strong>Title:</strong> ${task.title}</p>
              <p><strong>Project:</strong> ${task.project?.name || "No Project Attached"}</p>
              <p><strong>Priority:</strong> ${task.priority}</p>
              <p><strong>Due Date:</strong> ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Lama sheegin'}</p>
            </div>
            <p>Fadlan gal nidaamka si aad u aragto faahfaahin dheeraad ah.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXTAUTH_URL}/tasks" style="background-color: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Tasks</a>
            </div>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #888; text-align: center;">Task Manager System &copy; 2024</p>
          </div>
        `,
      }).catch((mailError) => {
        console.error("Failed to send assignment mail", mailError);
      });
    }

    return jsonOk({ data: task }, 201);
  } catch (error) {
    console.error("POST /api/tasks error", error);
    return jsonError("Failed to create task", 500);
  }
}
