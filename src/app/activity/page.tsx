"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  ChevronLeft,
  ChevronRight,
  FilterX,
  History,
  MessageSquare,
  Pencil,
  PlusCircle,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTime, timeAgo } from "@/lib/dates";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

interface Activity {
  id: string;
  action: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string; role: string } | null;
  task: {
    id: string;
    title: string;
    status: string;
    project: { id: string; name: string } | null;
  };
}

interface Option {
  id: string;
  name: string;
}

const EMPTY: Activity[] = [];
const EMPTY_OPTIONS: Option[] = [];

const actionOptions = [
  { value: "CREATED", label: "Task created", icon: PlusCircle, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
  { value: "STATUS_CHANGED", label: "Status changed", icon: RefreshCw, color: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" },
  { value: "ASSIGNED", label: "Assigned", icon: UserCheck, color: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300" },
  { value: "UPDATED", label: "Details / dates changed", icon: Pencil, color: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  { value: "COMMENTED", label: "Commented", icon: MessageSquare, color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
];

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

export default function ActivityPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canManage = role === "ADMIN" || role === "MANAGER";

  const [projectFilter, setProjectFilter] = useState("ALL");
  const [userFilter, setUserFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const queryUrl = useMemo(() => {
    const parameters = new URLSearchParams({ page: String(page), pageSize: "30" });
    if (projectFilter !== "ALL") parameters.set("projectId", projectFilter);
    if (userFilter !== "ALL") parameters.set("userId", userFilter);
    if (actionFilter !== "ALL") parameters.set("action", actionFilter);
    return `/api/activity?${parameters.toString()}`;
  }, [actionFilter, page, projectFilter, userFilter]);

  const { data, isLoading } = useSWR(queryUrl, fetcher, { keepPreviousData: true, refreshInterval: 30000 });
  const { data: projectsResponse } = useSWR(canManage ? "/api/projects" : null, fetcher, { revalidateOnFocus: false });
  const { data: staffResponse } = useSWR(canManage ? "/api/team" : null, fetcher, { revalidateOnFocus: false });

  const activities = (data?.data as Activity[] | undefined) ?? EMPTY;
  const projects = (projectsResponse?.data as Option[] | undefined) ?? EMPTY_OPTIONS;
  const staff = (staffResponse?.data as Option[] | undefined) ?? EMPTY_OPTIONS;
  const pagination = data?.pagination ?? { page, totalPages: 1, total: 0 };

  const groups = useMemo(() => {
    const result: { label: string; items: Activity[] }[] = [];
    activities.forEach((activity) => {
      const label = dayLabel(activity.createdAt);
      const last = result[result.length - 1];
      if (last?.label === label) last.items.push(activity);
      else result.push({ label, items: [activity] });
    });
    return result;
  }, [activities]);

  const hasFilters = projectFilter !== "ALL" || userFilter !== "ALL" || actionFilter !== "ALL";
  const clearFilters = () => {
    setProjectFilter("ALL");
    setUserFilter("ALL");
    setActionFilter("ALL");
    setPage(1);
  };

  return (
    <div className="space-y-6 pb-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Task Activity</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {canManage ? "Everything that happens on tasks across all projects: who did what, and when." : "Everything that happens on your tasks: who did what, and when."}
        </p>
      </header>

      <Card className="gap-0 rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <Select value={projectFilter} onValueChange={(value) => { setProjectFilter(value); setPage(1); }}>
              <SelectTrigger className="h-9 w-48"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">All projects</SelectItem>{projects.map((project) => <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>)}</SelectContent>
            </Select>
          )}
          {canManage && (
            <Select value={userFilter} onValueChange={(value) => { setUserFilter(value); setPage(1); }}>
              <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">Everyone</SelectItem>{staff.map((person) => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>)}</SelectContent>
            </Select>
          )}
          <Select value={actionFilter} onValueChange={(value) => { setActionFilter(value); setPage(1); }}>
            <SelectTrigger className="h-9 w-52"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">All kinds of activity</SelectItem>{actionOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="ghost" size="sm" className="h-9 text-xs" disabled={!hasFilters} onClick={clearFilters}><FilterX className="h-3.5 w-3.5" /> Clear filters</Button>
          <span className="ml-auto text-xs text-slate-400">{pagination.total} {pagination.total === 1 ? "entry" : "entries"}</span>
        </div>
      </Card>

      <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {isLoading && !data ? (
          <div className="space-y-3">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />)}</div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <History className="h-10 w-10 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-600 dark:text-slate-300">No activity yet</p>
            <p className="mt-1 text-xs text-slate-400">Creating, updating, assigning or commenting on tasks will show up here.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.label}>
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">{group.label}</h2>
                <ol className="ml-3 space-y-4 border-l border-slate-200 dark:border-slate-700">
                  {group.items.map((activity) => {
                    const style = actionOptions.find((option) => option.value === activity.action) ?? actionOptions[3];
                    const Icon = style.icon;
                    return (
                      <li key={activity.id} className="relative ml-6">
                        <span className={`absolute -left-9 top-0 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${style.color}`}>
                          <Icon className="h-3 w-3" />
                        </span>
                        <p className="text-sm text-slate-700 dark:text-slate-200">
                          <strong>{activity.user?.name ?? "Deleted user"}</strong> {activity.message}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">{activity.task.title}</span>
                          {activity.task.project && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{activity.task.project.name}</span>}
                          <span title={formatDateTime(activity.createdAt)}>{formatDateTime(activity.createdAt)} · {timeAgo(activity.createdAt)}</span>
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
            <Button variant="outline" size="icon-sm" disabled={pagination.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft /></Button>
            <span className="rounded-md border border-slate-200 px-3 py-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300">{pagination.page} of {pagination.totalPages}</span>
            <Button variant="outline" size="icon-sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}><ChevronRight /></Button>
          </div>
        )}
      </Card>
    </div>
  );
}
