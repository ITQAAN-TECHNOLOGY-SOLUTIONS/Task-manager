import { Priority, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isEnumValue, jsonError, jsonOk, requireAuth } from "@/lib/api";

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

    if (status && !isEnumValue(Status, status)) {
      return jsonError("Invalid status value", 400);
    }

    if (priority && !isEnumValue(Priority, priority)) {
      return jsonError("Invalid priority value", 400);
    }

    const normalizedStatus = status as (typeof Status)[keyof typeof Status] | undefined;
    const normalizedPriority = priority as (typeof Priority)[keyof typeof Priority] | undefined;

    const tasks = await db.task.findMany({
      where: {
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
        ...(projectId ? { projectId } : {}),
        ...(assigneeId ? { assigneeId } : {}),
        ...(dueFrom || dueTo
          ? {
              dueDate: {
                ...(dueFrom ? { gte: dueFrom } : {}),
                ...(dueTo ? { lte: dueTo } : {}),
              },
            }
          : {}),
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
      orderBy: [{ dueDate: "asc" }, { title: "asc" }],
    });

    return jsonOk({ data: tasks });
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

    if (!title || !projectId) {
      return jsonError("title and projectId are required", 400);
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

    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });

    if (!project) {
      return jsonError("Invalid projectId", 400);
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
        projectId,
        assigneeId: assigneeId ?? null,
        priority,
        status,
        dueDate,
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

    return jsonOk({ data: task }, 201);
  } catch (error) {
    console.error("POST /api/tasks error", error);
    return jsonError("Failed to create task", 500);
  }
}
