"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import {
  AlertTriangle,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Unable to load report");
  return response.json();
};

interface ProjectPerformance {
  id: string;
  name: string;
  totalTasks: number;
  completedTasks: number;
  progress: number;
}

interface ReportSummary {
  totalProjects: number;
  totalTasks: number;
  totalClients: number;
  totalStaff: number;
  overdueTasks: number;
  completionRate: number;
  statusBreakdown: Record<string, number>;
  priorityBreakdown: Record<string, number>;
  projectPerformance: ProjectPerformance[];
  finance: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
  };
}

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: "#15803d",
  IN_PROGRESS: "#22c55e",
  PENDING: "#bbf7d0",
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: "var(--brand)",
  MEDIUM: "#4ade80",
  HIGH: "#f59e0b",
  CRITICAL: "#ef4444",
};

const timeframeLabels: Record<string, string> = {
  WEEKLY: "Last 7 days",
  MONTHLY: "Last 30 days",
  YEARLY: "Last 12 months",
  ALL: "All time",
};

const formatLabel = (value: string) =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

export default function ReportsPage() {
  const [timeframe, setTimeframe] = useState("YEARLY");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const { data: response, error, isLoading } = useSWR(
    `/api/report/summary?timeframe=${timeframe}`,
    fetcher,
    { revalidateOnFocus: false },
  );
  const data = response?.data as ReportSummary | undefined;

  const statusData = useMemo(
    () =>
      data
        ? Object.entries(data.statusBreakdown).map(([name, value]) => ({ name, value }))
        : [],
    [data],
  );
  const priorityData = useMemo(
    () =>
      data
        ? Object.entries(data.priorityBreakdown).map(([name, value]) => ({ name, value }))
        : [],
    [data],
  );
  const filteredProjects = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    return term
      ? data.projectPerformance.filter((project) => project.name.toLowerCase().includes(term))
      : data.projectPerformance;
  }, [data, search]);
  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const downloadCsv = () => {
    if (!data) return;
    const rows = [
      ["Metric", "Value"],
      ["Timeframe", timeframeLabels[timeframe]],
      ["Projects created", data.totalProjects],
      ["Tasks created", data.totalTasks],
      ["Completed tasks", data.statusBreakdown.COMPLETED || 0],
      ["Completion rate", `${data.completionRate}%`],
      ["Income", data.finance.totalIncome],
      ["Expenses", data.finance.totalExpense],
      ["Net profit", data.finance.netProfit],
      [],
      ["Project", "Completed tasks", "Total tasks", "Progress"],
      ...data.projectPerformance.map((project) => [
        project.name,
        project.completedTasks,
        project.totalTasks,
        `${project.progress}%`,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `taskly-report-${timeframe.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const downloadPdf = () => {
    if (!data) return;
    const document = new jsPDF();
    document.setFontSize(20);
    document.text("Taskly Management Report", 14, 20);
    document.setFontSize(10);
    document.setTextColor(90);
    document.text(timeframeLabels[timeframe], 14, 28);
    autoTable(document, {
      startY: 35,
      head: [["Metric", "Value"]],
      body: [
        ["Projects created", data.totalProjects],
        ["Tasks created", data.totalTasks],
        ["Completed tasks", data.statusBreakdown.COMPLETED || 0],
        ["Completion rate", `${data.completionRate}%`],
        ["Net profit", formatMoney(data.finance.netProfit)],
      ],
      headStyles: { fillColor: [18, 60, 45] },
    });
    const typedDocument = document as jsPDF & { lastAutoTable?: { finalY: number } };
    const nextY = (typedDocument.lastAutoTable?.finalY ?? 75) + 12;
    document.setFontSize(13);
    document.setTextColor(20);
    document.text("Project Performance", 14, nextY);
    autoTable(document, {
      startY: nextY + 5,
      head: [["Project", "Completed", "Tasks", "Progress"]],
      body: data.projectPerformance.map((project) => [
        project.name,
        project.completedTasks,
        project.totalTasks,
        `${project.progress}%`,
      ]),
      headStyles: { fillColor: [18, 60, 45] },
    });
    document.save(`taskly-report-${timeframe.toLowerCase()}.pdf`);
  };

  const downloadExcel = () => {
    if (!data) return;
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet([
        { Metric: "Timeframe", Value: timeframeLabels[timeframe] },
        { Metric: "Projects created", Value: data.totalProjects },
        { Metric: "Tasks created", Value: data.totalTasks },
        { Metric: "Completed tasks", Value: data.statusBreakdown.COMPLETED || 0 },
        { Metric: "Completion rate", Value: `${data.completionRate}%` },
        { Metric: "Income", Value: data.finance.totalIncome },
        { Metric: "Expenses", Value: data.finance.totalExpense },
        { Metric: "Net profit", Value: data.finance.netProfit },
      ]),
      "Summary",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        data.projectPerformance.map((project) => ({
          Project: project.name,
          Completed: project.completedTasks,
          Tasks: project.totalTasks,
          "Progress (%)": project.progress,
        })),
      ),
      "Projects",
    );
    XLSX.writeFile(workbook, `taskly-report-${timeframe.toLowerCase()}.xlsx`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-8">
        <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="h-96 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-96 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="grid min-h-64 place-items-center rounded-xl border-slate-200 p-8 text-center">
        <div>
          <AlertTriangle className="mx-auto mb-3 text-red-500" />
          <h2 className="font-semibold">Could not load reports</h2>
          <p className="mt-1 text-sm text-slate-500">Please refresh the page and try again.</p>
        </div>
      </Card>
    );
  }

  const statCards = [
    { label: "Projects created", value: data.totalProjects, detail: timeframeLabels[timeframe], icon: BriefcaseBusiness },
    { label: "Tasks created", value: data.totalTasks, detail: `${data.completionRate}% completed`, icon: BarChart3 },
    { label: "Completed tasks", value: data.statusBreakdown.COMPLETED || 0, detail: `${data.overdueTasks} overdue`, icon: CheckCircle2 },
    { label: "Net profit", value: formatMoney(data.finance.netProfit), detail: `${formatMoney(data.finance.totalIncome)} income`, icon: CircleDollarSign },
  ];

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">Accurate project, task and financial performance in one place.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={timeframe} onValueChange={(value) => { setTimeframe(value); setPage(1); }}>
            <SelectTrigger className="w-40 bg-white dark:bg-slate-900"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="WEEKLY">Last 7 days</SelectItem>
              <SelectItem value="MONTHLY">Last 30 days</SelectItem>
              <SelectItem value="YEARLY">Last 12 months</SelectItem>
              <SelectItem value="ALL">All time</SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="bg-brand text-white hover:bg-brand-hover"><Download /> Export report</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={downloadPdf}><FileText /> PDF document</DropdownMenuItem>
              <DropdownMenuItem onClick={downloadExcel}><FileSpreadsheet /> Excel spreadsheet</DropdownMenuItem>
              <DropdownMenuItem onClick={downloadCsv}><Download /> CSV file</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
          <Card key={item.label} className="rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400"><item.icon className="h-5 w-5" /></div>
              <div className="min-w-0"><p className="text-xs text-slate-500">{item.label}</p><p className="truncate text-2xl font-bold text-slate-950 dark:text-white">{item.value}</p><p className="truncate text-[10px] text-emerald-700 dark:text-emerald-400">{item.detail}</p></div>
            </div>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr_1.25fr]">
        <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div><h2 className="font-bold text-slate-900 dark:text-white">Task status</h2><p className="text-xs text-slate-500">Tasks created during this period</p></div>
          <div className="h-60"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={86} paddingAngle={3}>{statusData.map((item) => <Cell key={item.name} fill={STATUS_COLORS[item.name]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          <div className="space-y-2">{statusData.map((item) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-slate-500"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[item.name] }} />{formatLabel(item.name)}</span><strong>{item.value}</strong></div>)}</div>
        </Card>

        <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div><h2 className="font-bold text-slate-900 dark:text-white">Task priority</h2><p className="text-xs text-slate-500">Workload by urgency</p></div>
          <div className="h-60"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={priorityData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={86} paddingAngle={3}>{priorityData.map((item) => <Cell key={item.name} fill={PRIORITY_COLORS[item.name]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          <div className="space-y-2">{priorityData.map((item) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-slate-500"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[item.name] }} />{formatLabel(item.name)}</span><strong>{item.value}</strong></div>)}</div>
        </Card>

        <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between"><div><h2 className="font-bold text-slate-900 dark:text-white">Financial overview</h2><p className="text-xs text-slate-500">Transactions during this period</p></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${data.finance.netProfit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{data.finance.netProfit >= 0 ? "POSITIVE" : "NEGATIVE"}</span></div>
          <div className="mt-8 space-y-5">
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4 dark:bg-emerald-500/10"><span className="flex items-center gap-3 text-sm font-medium text-emerald-800 dark:text-emerald-400"><TrendingUp /> Income</span><strong className="text-emerald-800 dark:text-emerald-400">{formatMoney(data.finance.totalIncome)}</strong></div>
            <div className="flex items-center justify-between rounded-xl bg-red-50 p-4 dark:bg-red-500/10"><span className="flex items-center gap-3 text-sm font-medium text-red-700 dark:text-red-400"><TrendingDown /> Expenses</span><strong className="text-red-700 dark:text-red-400">{formatMoney(data.finance.totalExpense)}</strong></div>
            <div className="flex items-center justify-between border-t pt-5"><span className="text-sm font-semibold text-slate-500">Net balance</span><strong className={`text-xl ${data.finance.netProfit >= 0 ? "text-emerald-700" : "text-red-600"}`}>{formatMoney(data.finance.netProfit)}</strong></div>
          </div>
        </Card>
      </section>

      <Card className="rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4"><h2 className="font-bold text-slate-900 dark:text-white">Project completion</h2><p className="text-xs text-slate-500">Projects with task activity in {timeframeLabels[timeframe].toLowerCase()}</p></div>
        <div className="h-72">
          {data.projectPerformance.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.projectPerformance.slice(0, 10)}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval={0} tickFormatter={(value) => String(value).slice(0, 14)} /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="progress" fill="var(--brand)" radius={[5, 5, 0, 0]} maxBarSize={46} /></BarChart></ResponsiveContainer> : <div className="grid h-full place-items-center text-sm text-slate-400">No project task activity for this period.</div>}
        </div>
      </Card>

      <Card className="gap-0 overflow-hidden rounded-xl border-slate-200/80 bg-white py-0 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-bold text-slate-900 dark:text-white">Project performance</h2><p className="text-xs text-slate-500">Completion details for every active project in the report.</p></div>
          <div className="flex gap-2"><Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1); }}><SelectTrigger className="w-20"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="5">5</SelectItem><SelectItem value="10">10</SelectItem><SelectItem value="25">25</SelectItem></SelectContent></Select><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search projects..." className="w-56 bg-slate-50 pl-9 dark:bg-slate-950" /></div></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead className="bg-brand-deep text-[10px] font-bold uppercase tracking-wider text-white"><tr><th className="px-5 py-3.5">No.</th><th className="px-4 py-3.5">Project</th><th className="px-4 py-3.5">Task progress</th><th className="px-4 py-3.5">Performance</th><th className="px-5 py-3.5 text-right">Status</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{paginatedProjects.length ? paginatedProjects.map((project, index) => <tr key={project.id} className="hover:bg-emerald-50/30 dark:hover:bg-emerald-500/5"><td className="px-5 py-4 text-xs text-slate-400">{(currentPage - 1) * pageSize + index + 1}</td><td className="px-4 py-4 font-semibold text-slate-900 dark:text-white">{project.name}</td><td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">{project.completedTasks} of {project.totalTasks} completed</td><td className="px-4 py-4"><div className="flex items-center gap-3"><div className="h-2 w-full max-w-52 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-brand" style={{ width: `${project.progress}%` }} /></div><strong className="w-10 text-xs">{project.progress}%</strong></div></td><td className="px-5 py-4 text-right"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${project.progress === 100 ? "bg-emerald-50 text-emerald-700" : project.progress > 0 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{project.progress === 100 ? "COMPLETED" : project.progress > 0 ? "IN PROGRESS" : "PENDING"}</span></td></tr>) : <tr><td colSpan={5} className="py-14 text-center text-sm text-slate-400">No matching projects found.</td></tr>}</tbody></table></div>
        <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-slate-400"><span>{filteredProjects.length ? `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filteredProjects.length)} of ${filteredProjects.length}` : "0 projects"}</span><div className="flex items-center gap-2"><Button variant="outline" size="icon-sm" disabled={currentPage <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft /></Button><span className="rounded-md border px-3 py-1.5">{currentPage} of {totalPages}</span><Button variant="outline" size="icon-sm" disabled={currentPage >= totalPages} onClick={() => setPage((value) => value + 1)}><ChevronRight /></Button></div></div>
      </Card>
    </div>
  );
}
