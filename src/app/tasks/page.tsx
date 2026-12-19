"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import { TaskDetailModal } from "@/components/TaskDetailModal";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { dateTimeInputToIso, deadlineState, formatDateTime, toDateTimeInput } from "@/lib/dates";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";
type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  startDate?: string | null;
  dueDate?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  assignee?: { id: string; name: string; email: string } | null;
  project?: { id: string; name: string; status: string } | null;
}

interface ProjectOption {
  id: string;
  name: string;
}

interface StaffOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const EMPTY_TASKS: Task[] = [];
const EMPTY_PROJECTS: ProjectOption[] = [];
const EMPTY_STAFF: StaffOption[] = [];

const statusLabels: Record<TaskStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Complete",
};

const statusStyles: Record<TaskStatus, string> = {
  PENDING: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300",
};

const priorityStyles: Record<TaskPriority, string> = {
  LOW: "text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300",
  MEDIUM: "text-amber-700 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-300",
  HIGH: "text-orange-700 bg-orange-50 dark:bg-orange-500/10 dark:text-orange-300",
  CRITICAL: "text-red-700 bg-red-50 dark:bg-red-500/10 dark:text-red-300",
};

const deadlineLabels = {
  completed_on_time: "Completed",
  completed_late: "Completed late",
  overdue: "Overdue",
  due: "In schedule",
  none: "No deadline",
} as const;

function taskCode(id: string) {
  return `TSK-${id.replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function taskProgress(status: TaskStatus) {
  if (status === "COMPLETED") return 100;
  if (status === "IN_PROGRESS") return 50;
  return 0;
}

async function responseError(response: Response, fallback: string) {
  try {
    const body = await response.json();
    return body.error || fallback;
  } catch {
    return fallback;
  }
}

export default function TasksPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canManage = role === "ADMIN" || role === "MANAGER";
  const canDelete = role === "ADMIN";

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const queryUrl = useMemo(() => {
    const parameters = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (deferredSearch.trim()) parameters.set("q", deferredSearch.trim());
    if (statusFilter !== "ALL") parameters.set("status", statusFilter);
    if (priorityFilter !== "ALL") parameters.set("priority", priorityFilter);
    if (assigneeFilter !== "ALL") parameters.set("assigneeId", assigneeFilter === "UNASSIGNED" ? "none" : assigneeFilter);
    if (projectFilter !== "ALL") parameters.set("projectId", projectFilter === "UNASSIGNED" ? "none" : projectFilter);
    return `/api/tasks?${parameters.toString()}`;
  }, [assigneeFilter, deferredSearch, page, pageSize, priorityFilter, projectFilter, statusFilter]);

  const { data: tasksResponse, mutate: mutateTasks, isLoading } = useSWR(queryUrl, fetcher, { keepPreviousData: true, revalidateOnFocus: false });
  const { data: projectsResponse } = useSWR(canManage ? "/api/projects" : null, fetcher, { revalidateOnFocus: false });
  const { data: staffResponse } = useSWR(canManage ? "/api/team" : null, fetcher, { revalidateOnFocus: false });

  const tasks = (tasksResponse?.data as Task[] | undefined) ?? EMPTY_TASKS;
  const projects = (projectsResponse?.data as ProjectOption[] | undefined) ?? EMPTY_PROJECTS;
  const staff = (staffResponse?.data as StaffOption[] | undefined) ?? EMPTY_STAFF;
  const pagination = (tasksResponse?.pagination as Pagination | undefined) ?? { page, pageSize, total: 0, totalPages: 1 };

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState("none");
  const [selectedAssigneeId, setSelectedAssigneeId] = useState("none");
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority>("MEDIUM");
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>("PENDING");
  const [saving, setSaving] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const hasFilters = Boolean(search) || statusFilter !== "ALL" || priorityFilter !== "ALL" || assigneeFilter !== "ALL" || projectFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setAssigneeFilter("ALL");
    setProjectFilter("ALL");
    setPage(1);
  };

  const openCreateTask = () => {
    setEditingTask(null);
    setSelectedProjectId("none");
    setSelectedAssigneeId("none");
    setSelectedPriority("MEDIUM");
    setSelectedStatus("PENDING");
    setTaskDialogOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setSelectedProjectId(task.project?.id || "none");
    setSelectedAssigneeId(task.assignee?.id || "none");
    setSelectedPriority(task.priority);
    setSelectedStatus(task.status);
    setTaskDialogOpen(true);
  };

  const handleTaskSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const body = {
      title: formData.get("title"),
      description: formData.get("description"),
      startDate: dateTimeInputToIso(formData.get("startDate")),
      dueDate: dateTimeInputToIso(formData.get("dueDate")),
      projectId: selectedProjectId === "none" ? null : selectedProjectId,
      assigneeId: selectedAssigneeId === "none" ? null : selectedAssigneeId,
      priority: selectedPriority,
      status: selectedStatus,
    };

    try {
      const response = await fetch(editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks", {
        method: editingTask ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not save task"));
        return;
      }
      toast.success(editingTask ? "Task updated" : "Task created");
      setTaskDialogOpen(false);
      setEditingTask(null);
      if (!editingTask && page !== 1) setPage(1);
      else await mutateTasks();
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async (task: Task) => {
    if (!confirm(`Delete ${task.title}?`)) return;
    try {
      const response = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not delete task"));
        return;
      }
      toast.success("Task deleted");
      if (tasks.length === 1 && page > 1) setPage((current) => current - 1);
      else await mutateTasks();
    } catch {
      toast.error("Network error");
    }
  };

  const handleStatusUpdate = async (task: Task, status: TaskStatus) => {
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not update status"));
        return;
      }
      toast.success("Task status updated");
      await mutateTasks();
    } catch {
      toast.error("Network error");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Tasks Management</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage, filter and track all tasks in one place.</p>
      </header>

      <Card className="gap-0 overflow-hidden rounded-xl border-slate-200/80 bg-white py-0 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Show</span>
              <Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1); }}>
                <SelectTrigger className="h-9 w-20"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="5">5</SelectItem><SelectItem value="10">10</SelectItem><SelectItem value="25">25</SelectItem><SelectItem value="50">50</SelectItem></SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); setPage(1); }}>
                <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="ALL">All statuses</SelectItem><SelectItem value="PENDING">Pending</SelectItem><SelectItem value="IN_PROGRESS">In progress</SelectItem><SelectItem value="COMPLETED">Completed</SelectItem></SelectContent>
              </Select>
              {canManage && (
                <Select value={assigneeFilter} onValueChange={(value) => { setAssigneeFilter(value); setPage(1); }}>
                  <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="ALL">All users</SelectItem><SelectItem value="UNASSIGNED">Unassigned</SelectItem>{staff.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative sm:w-72">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search tasks..." className="h-9 bg-slate-50 pl-9 dark:bg-slate-950" />
              </div>
              {canManage && <Button className="h-9 bg-brand text-white hover:bg-brand-hover" onClick={openCreateTask}><Plus className="h-4 w-4" /> Create task</Button>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={priorityFilter} onValueChange={(value) => { setPriorityFilter(value); setPage(1); }}>
              <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">All priorities</SelectItem><SelectItem value="LOW">Low</SelectItem><SelectItem value="MEDIUM">Medium</SelectItem><SelectItem value="HIGH">High</SelectItem><SelectItem value="CRITICAL">Critical</SelectItem></SelectContent>
            </Select>
            <Select value={projectFilter} onValueChange={(value) => { setProjectFilter(value); setPage(1); }}>
              <SelectTrigger className="h-8 w-48 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">All projects</SelectItem><SelectItem value="UNASSIGNED">No project</SelectItem>{projects.map((project) => <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="ghost" size="sm" className="h-8 text-xs" disabled={!hasFilters} onClick={clearFilters}><FilterX className="h-3.5 w-3.5" /> Clear filters</Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left">
            <thead className="bg-brand-deep text-[10px] font-bold uppercase tracking-wider text-white">
              <tr>
                <th className="px-4 py-3.5">No.</th>
                <th className="px-4 py-3.5">Task</th>
                <th className="px-4 py-3.5">Assigned to</th>
                <th className="px-4 py-3.5">Project</th>
                <th className="px-4 py-3.5">Progress</th>
                <th className="px-4 py-3.5">Schedule</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                Array.from({ length: pageSize }).map((_, index) => <tr key={index} className="animate-pulse"><td colSpan={8} className="px-4 py-3"><div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800" /></td></tr>)
              ) : tasks.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-16 text-center"><p className="font-semibold text-slate-600 dark:text-slate-300">No tasks found</p><p className="mt-1 text-xs text-slate-400">Change the filters or create a new task.</p></td></tr>
              ) : tasks.map((task, index) => {
                const progress = taskProgress(task.status);
                const deadline = deadlineState(task);
                const late = deadline === "overdue" || deadline === "completed_late";
                return (
                  <tr key={task.id} className="text-sm transition-colors hover:bg-emerald-50/30 dark:hover:bg-emerald-500/5">
                    <td className="px-4 py-3.5"><p className="text-xs text-slate-400">{(pagination.page - 1) * pagination.pageSize + index + 1}</p><p className="mt-0.5 text-[9px] font-bold text-emerald-800 dark:text-emerald-400">{taskCode(task.id)}</p></td>
                    <td className="max-w-64 px-4 py-3.5"><p className="truncate font-semibold text-slate-900 dark:text-white">{task.title}</p><span className={`mt-1 inline-flex rounded px-1.5 py-0.5 text-[9px] font-bold ${priorityStyles[task.priority]}`}>{task.priority}</span></td>
                    <td className="px-4 py-3.5">
                      {task.assignee ? <div className="flex items-center gap-2"><Avatar className="h-8 w-8"><AvatarFallback className="bg-emerald-100 text-[10px] font-bold text-emerald-800">{initials(task.assignee.name)}</AvatarFallback></Avatar><div><p className="max-w-40 truncate text-xs font-semibold text-slate-800 dark:text-slate-200">{task.assignee.name}</p><p className="max-w-40 truncate text-[10px] text-slate-400">{task.assignee.email}</p></div></div> : <span className="text-xs text-slate-400">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3.5"><p className="max-w-44 truncate text-xs font-semibold text-slate-700 dark:text-slate-300">{task.project?.name || "No project"}</p></td>
                    <td className="px-4 py-3.5"><div className="flex items-center gap-2"><span className="w-8 text-xs font-semibold text-slate-600 dark:text-slate-300">{progress}%</span><div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-brand" style={{ width: `${progress}%` }} /></div></div></td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-2">
                        <CalendarDays className={`mt-0.5 h-4 w-4 shrink-0 ${late ? "text-red-500" : "text-emerald-800"}`} />
                        <div className="space-y-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                          <p className={`text-xs font-semibold ${late ? "text-red-600" : "text-slate-700 dark:text-slate-300"}`}>{deadlineLabels[deadline]}</p>
                          <p><span className="font-semibold text-slate-600 dark:text-slate-300">Start:</span> {formatDateTime(task.startDate, "Not set")}</p>
                          <p><span className="font-semibold text-slate-600 dark:text-slate-300">Due:</span> {formatDateTime(task.dueDate, "Not set")}</p>
                          {task.completedAt && <p className="text-emerald-700 dark:text-emerald-400"><span className="font-semibold">Done:</span> {formatDateTime(task.completedAt)}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {role === "TEAM_MEMBER" ? (
                        <Select value={task.status} onValueChange={(value) => handleStatusUpdate(task, value as TaskStatus)}><SelectTrigger className="h-8 w-36 text-[10px] font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PENDING">Pending</SelectItem><SelectItem value="IN_PROGRESS">In progress</SelectItem><SelectItem value="COMPLETED">Complete</SelectItem></SelectContent></Select>
                      ) : <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[task.status]}`}>{statusLabels[task.status]}</span>}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" className="text-emerald-800" onClick={() => setSelectedTask(task)} title="View task"><Eye /></Button>
                        {canManage && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm"><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEditTask(task)}><Pencil /> Edit task</DropdownMenuItem>{canDelete && <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onClick={() => handleDeleteTask(task)}><Trash2 /> Delete task</DropdownMenuItem></>}</DropdownMenuContent></DropdownMenu>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-400 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{pagination.total ? `${(pagination.page - 1) * pagination.pageSize + 1}-${Math.min(pagination.page * pagination.pageSize, pagination.total)} of ${pagination.total}` : "0 tasks"}</span>
          <div className="flex items-center gap-2"><Button variant="outline" size="icon-sm" disabled={pagination.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft /></Button><span className="rounded-md border border-slate-200 px-3 py-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300">{pagination.page} of {pagination.totalPages}</span><Button variant="outline" size="icon-sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}><ChevronRight /></Button></div>
        </div>
      </Card>

      <Dialog open={taskDialogOpen} onOpenChange={(open) => { setTaskDialogOpen(open); if (!open) setEditingTask(null); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editingTask ? "Edit task" : "Create task"}</DialogTitle><DialogDescription>{editingTask ? "Update task details, assignment and status." : "Add a task and assign it to a project or staff member."}</DialogDescription></DialogHeader>
          <TaskForm task={editingTask} projects={projects} staff={staff} projectId={selectedProjectId} setProjectId={setSelectedProjectId} assigneeId={selectedAssigneeId} setAssigneeId={setSelectedAssigneeId} priority={selectedPriority} setPriority={setSelectedPriority} status={selectedStatus} setStatus={setSelectedStatus} saving={saving} onSubmit={handleTaskSubmit} />
        </DialogContent>
      </Dialog>

      <TaskDetailModal task={selectedTask} open={Boolean(selectedTask)} onClose={() => setSelectedTask(null)} />
    </div>
  );
}

function TaskForm({ task, projects, staff, projectId, setProjectId, assigneeId, setAssigneeId, priority, setPriority, status, setStatus, saving, onSubmit }: {
  task: Task | null;
  projects: ProjectOption[];
  staff: StaffOption[];
  projectId: string;
  setProjectId: (value: string) => void;
  assigneeId: string;
  setAssigneeId: (value: string) => void;
  priority: TaskPriority;
  setPriority: (value: TaskPriority) => void;
  status: TaskStatus;
  setStatus: (value: TaskStatus) => void;
  saving: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="grid gap-4 pt-2 sm:grid-cols-2">
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Task title<Input name="title" defaultValue={task?.title} required /></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Project<Select value={projectId} onValueChange={setProjectId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No project</SelectItem>{projects.map((project) => <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>)}</SelectContent></Select></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Assigned user<Select value={assigneeId} onValueChange={setAssigneeId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Unassigned</SelectItem>{staff.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}</SelectContent></Select></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Priority<Select value={priority} onValueChange={(value) => setPriority(value as TaskPriority)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="LOW">Low</SelectItem><SelectItem value="MEDIUM">Medium</SelectItem><SelectItem value="HIGH">High</SelectItem><SelectItem value="CRITICAL">Critical</SelectItem></SelectContent></Select></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Status<Select value={status} onValueChange={(value) => setStatus(value as TaskStatus)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PENDING">Pending</SelectItem><SelectItem value="IN_PROGRESS">In progress</SelectItem><SelectItem value="COMPLETED">Completed</SelectItem></SelectContent></Select></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Start date &amp; time<Input name="startDate" type="datetime-local" defaultValue={toDateTimeInput(task?.startDate)} /></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Deadline (end) date &amp; time<Input name="dueDate" type="datetime-local" defaultValue={toDateTimeInput(task?.dueDate)} /></label>
      {task && (task.startedAt || task.completedAt) && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-slate-950 dark:text-slate-400 sm:col-span-2">
          Actually started: <strong>{formatDateTime(task.startedAt, "not yet")}</strong> · Actually completed: <strong>{formatDateTime(task.completedAt, "not yet")}</strong>
          <span className="block text-[10px] text-slate-400">These are recorded automatically when the status changes.</span>
        </p>
      )}
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Description<Textarea name="description" rows={4} defaultValue={task?.description || ""} placeholder="Task instructions..." /></label>
      <Button type="submit" disabled={saving} className="mt-1 bg-brand text-white hover:bg-brand-hover sm:col-span-2">{saving ? "Saving..." : task ? "Save changes" : "Create task"}</Button>
    </form>
  );
}
