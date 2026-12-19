"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FolderKanban,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTheme } from "@/components/ThemeProvider";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

interface DashboardTask {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  project?: { id: string; name: string } | null;
  assignee?: { id: string; name: string; email: string; role: string } | null;
}

interface DashboardStats {
  counts: {
    totalProjects: number;
    totalTasks: number;
    totalClients: number;
    totalTeam: number;
  };
  taskStatus: {
    completed: number;
    inProgress: number;
    pending: number;
    overdue: number;
    highPriority: number;
    completionRate: number;
  };
  priorityBreakdown: Record<string, number>;
  dailyActivity: Array<{
    date: string;
    label: string;
    created: number;
    due: number;
  }>;
  recentTasks: DashboardTask[];
  overdueTasks: DashboardTask[];
}

const statusStyles: Record<string, string> = {
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300",
  IN_PROGRESS: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300",
  PENDING: "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300",
};

const priorityStyles: Record<string, string> = {
  CRITICAL: "text-red-600 dark:text-red-400",
  HIGH: "text-orange-600 dark:text-orange-400",
  MEDIUM: "text-amber-600 dark:text-amber-400",
  LOW: "text-emerald-700 dark:text-emerald-400",
};

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function formatDate(date: string | null, language: string) {
  if (!date) return "No due date";
  return new Intl.DateTimeFormat(language === "so" ? "so-SO" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

function MiniTrend({ muted = false }: { muted?: boolean }) {
  return (
    <svg viewBox="0 0 60 24" className="h-6 w-16" aria-hidden="true">
      <path
        d="M2 18 15 14l12 4 12-13 19 7"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        className={muted ? "text-emerald-300" : "text-emerald-700 dark:text-emerald-400"}
      />
    </svg>
  );
}

function TaskTable({
  tasks,
  language,
  emptyTitle = "No tasks available",
  emptyDescription = "New tasks will appear here.",
}: {
  tasks: DashboardTask[];
  language: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (!tasks.length) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
        <ClipboardCheck className="mb-3 h-8 w-8 text-emerald-700/30" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{emptyTitle}</p>
        <p className="mt-1 text-xs text-slate-400">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left">
        <thead>
          <tr className="border-y border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
            <th className="px-5 py-3">Task</th>
            <th className="px-4 py-3">Assigned to</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Priority</th>
            <th className="px-5 py-3">Due date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {tasks.map((task) => (
            <tr key={task.id} className="text-sm transition-colors hover:bg-emerald-50/30 dark:hover:bg-emerald-500/5">
              <td className="max-w-60 px-5 py-4">
                <p className="truncate font-semibold text-slate-900 dark:text-white">{task.title}</p>
                <p className="mt-0.5 truncate text-xs text-slate-400">{task.project?.name || "No project"}</p>
              </td>
              <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                {task.assignee?.name || "Unassigned"}
              </td>
              <td className="px-4 py-4">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[task.status] || statusStyles.PENDING}`}>
                  {formatStatus(task.status)}
                </span>
              </td>
              <td className={`px-4 py-4 text-xs font-bold ${priorityStyles[task.priority] || "text-slate-500"}`}>
                {task.priority}
              </td>
              <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                {formatDate(task.dueDate, language)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-20 rounded-xl bg-white dark:bg-slate-900" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 rounded-xl bg-white dark:bg-slate-900" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="h-80 rounded-xl bg-white dark:bg-slate-900 xl:col-span-2" />
        <div className="h-80 rounded-xl bg-white dark:bg-slate-900" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const { language } = useTheme();
  const router = useRouter();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const userName = session?.user?.name || "Admin";
  const { data: response, isLoading, isValidating, mutate } = useSWR(
    status === "authenticated" && role !== "TEAM_MEMBER" ? "/api/dashboard/stats" : null,
    fetcher,
    { revalidateOnFocus: false },
  );

  useEffect(() => {
    if (status !== "loading" && role === "TEAM_MEMBER") router.push("/tasks");
  }, [role, router, status]);

  if (status === "loading" || isLoading) return <DashboardSkeleton />;
  if (role === "TEAM_MEMBER") return null;

  const stats = response?.data as DashboardStats | undefined;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = new Date();
  const rangeStart = new Date(today);
  rangeStart.setDate(today.getDate() - 6);
  const dateRange = `${rangeStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${today.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  const taskStatusData = [
    { name: "Completed", value: stats?.taskStatus.completed || 0, color: "var(--brand)" },
    { name: "In progress", value: stats?.taskStatus.inProgress || 0, color: "#22c55e" },
    { name: "Pending", value: stats?.taskStatus.pending || 0, color: "#bbf7d0" },
  ];
  const priorityData = [
    { name: "Low", value: stats?.priorityBreakdown.LOW || 0, color: "var(--brand)" },
    { name: "Medium", value: stats?.priorityBreakdown.MEDIUM || 0, color: "#4ade80" },
    { name: "High", value: stats?.priorityBreakdown.HIGH || 0, color: "#f59e0b" },
    { name: "Critical", value: stats?.priorityBreakdown.CRITICAL || 0, color: "#ef4444" },
  ];

  const adminTaskStats = [
    {
      label: "Total tasks",
      value: stats?.counts.totalTasks || 0,
      helper: `${stats?.taskStatus.completionRate || 0}% completed`,
      icon: BriefcaseBusiness,
    },
    {
      label: "Completed",
      value: stats?.taskStatus.completed || 0,
      helper: "Across all projects",
      icon: CheckCircle2,
    },
    {
      label: "Pending",
      value: stats?.taskStatus.pending || 0,
      helper: `${stats?.taskStatus.inProgress || 0} in progress`,
      icon: Clock3,
    },
    {
      label: "Overdue",
      value: stats?.taskStatus.overdue || 0,
      helper: "Needs attention",
      icon: AlertCircle,
    },
  ];

  const companyStats = [
    { label: "Projects", value: stats?.counts.totalProjects || 0, helper: "Registered projects", icon: FolderKanban },
    { label: "Staff members", value: stats?.counts.totalTeam || 0, helper: "Admin excluded", icon: Users },
    { label: "Clients", value: stats?.counts.totalClients || 0, helper: "Registered clients", icon: Building2 },
    { label: "High priority", value: stats?.taskStatus.highPriority || 0, helper: "High and critical", icon: AlertCircle },
  ];

  return (
    <div className="space-y-5 pb-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            {greeting}, {userName} <span aria-hidden="true">👋</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Here&apos;s what&apos;s happening with your team today.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <CalendarDays className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
            {dateRange}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-9 bg-white dark:bg-slate-900"
            onClick={() => mutate()}
            disabled={isValidating}
          >
            <RefreshCw className={`h-4 w-4 ${isValidating ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </section>

      <section>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Task overview</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {adminTaskStats.map((item, index) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`grid h-10 w-10 place-items-center rounded-xl ${index === 3 ? "bg-red-50 text-red-600 dark:bg-red-500/10" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400"}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{item.label}</p>
                      <p className="mt-0.5 text-2xl font-bold leading-none text-slate-950 dark:text-white">{item.value}</p>
                      <p className="mt-1.5 text-[10px] font-medium text-slate-400">{item.helper}</p>
                    </div>
                  </div>
                  <MiniTrend muted={index === 2} />
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Workspace overview</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {companyStats.map((item) => (
            <Card key={item.label} className="rounded-xl border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">{item.value}</p>
                  </div>
                </div>
                <p className="pb-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">{item.helper}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-12">
        <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-6">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">7-day task activity</h2>
            <p className="mt-0.5 text-xs text-slate-400">Tasks created and due each day</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats?.dailyActivity || []} margin={{ top: 8, right: 12, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Line type="monotone" dataKey="created" name="Created" stroke="var(--brand)" strokeWidth={3} dot={{ r: 3, fill: "#fff", strokeWidth: 2 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="due" name="Due" stroke="#4ade80" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Task status</h2>
          <div className="relative h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={taskStatusData} dataKey="value" innerRadius={52} outerRadius={76} paddingAngle={2} stroke="none">
                  {taskStatusData.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <strong className="text-2xl text-slate-950 dark:text-white">{stats?.counts.totalTasks || 0}</strong>
              <span className="text-[10px] text-slate-400">Total tasks</span>
            </div>
          </div>
          <div className="space-y-2">
            {taskStatusData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
                <strong className="text-slate-800 dark:text-slate-200">{item.value}</strong>
              </div>
            ))}
          </div>
        </Card>

        <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Tasks by priority</h2>
          <div className="relative h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={priorityData} dataKey="value" innerRadius={52} outerRadius={76} paddingAngle={2} stroke="none">
                  {priorityData.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <strong className="text-2xl text-slate-950 dark:text-white">{stats?.counts.totalTasks || 0}</strong>
              <span className="text-[10px] text-slate-400">Total tasks</span>
            </div>
          </div>
          <div className="space-y-2">
            {priorityData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
                <strong className="text-slate-800 dark:text-slate-200">{item.value}</strong>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-5 2xl:grid-cols-2">
        <Card className="gap-0 overflow-hidden rounded-xl border-slate-200/80 bg-white py-0 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent tasks</h2>
            <Link href="/tasks" className="text-xs font-bold text-emerald-800 hover:text-emerald-600 dark:text-emerald-400">View all</Link>
          </div>
          <TaskTable tasks={stats?.recentTasks || []} language={language} />
        </Card>
        <Card className="gap-0 overflow-hidden rounded-xl border-slate-200/80 bg-white py-0 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Overdue tasks</h2>
            <Link href="/tasks" className="text-xs font-bold text-emerald-800 hover:text-emerald-600 dark:text-emerald-400">View all</Link>
          </div>
          <TaskTable
            tasks={stats?.overdueTasks || []}
            language={language}
            emptyTitle="No overdue tasks"
            emptyDescription="Everything is currently on schedule."
          />
        </Card>
      </section>
    </div>
  );
}
