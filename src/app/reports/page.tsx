"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Briefcase,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileBarChart,
  Download,
  Calendar,
  MoreVertical,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ReportSummary {
  totalProjects: number;
  totalTasks: number;
  statusBreakdown: Record<string, number>;
  priorityBreakdown: Record<string, number>;
  projectPerformance: Array<{
    id: string;
    name: string;
    totalTasks: number;
    completedTasks: number;
    progress: number;
  }>;
  finance: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
  };
}

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444"];

export default function ReportsPage() {
  const [data, setData] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState("YEARLY"); // WEEKLY or YEARLY
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetch(`/api/report/summary?timeframe=${timeframe}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.data) setData(json.data);
      })
      .finally(() => setLoading(false));
  }, [timeframe]);

  const handleDownloadCSV = () => {
    if (!data) return;
    const csvContent = "data:text/csv;charset=utf-8,"
      + "Report Name,Value\n"
      + `Total Projects,${data.totalProjects}\n`
      + `Total Tasks,${data.totalTasks}\n`
      + `Completed Tasks,${data.statusBreakdown["COMPLETED"] || 0}\n`
      + `Net Profit,${data.finance.netProfit}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Taskly_Report_${timeframe.toLowerCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPDF = () => {
    if (!data) return;
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text(`Taskly ${timeframe} Report`, 14, 22);

    doc.setFontSize(14);
    doc.text("Executive Summary", 14, 35);
    autoTable(doc, {
      startY: 40,
      head: [["Metric", "Value"]],
      body: [
        ["Total Projects", data.totalProjects],
        ["Total Tasks", data.totalTasks],
        ["Completed Tasks", data.statusBreakdown["COMPLETED"] || 0],
        ["Net Profit ($)", data.finance.netProfit.toLocaleString()],
      ],
    });

    const finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.text("Project Performance", 14, finalY);
    autoTable(doc, {
      startY: finalY + 5,
      head: [["Project Name", "Completed Tasks", "Total Tasks", "Progress (%)"]],
      body: data.projectPerformance.map((p) => [
        p.name, p.completedTasks, p.totalTasks, p.progress
      ]),
    });

    doc.save(`Taskly_Report_${timeframe.toLowerCase()}.pdf`);
  };

  const handleDownloadExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();

    const summaryData = [
      { Metric: "Total Projects", Value: data.totalProjects },
      { Metric: "Total Tasks", Value: data.totalTasks },
      { Metric: "Completed Tasks", Value: data.statusBreakdown["COMPLETED"] || 0 },
      { Metric: "Net Profit ($)", Value: data.finance.netProfit },
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");

    const projectsData = data.projectPerformance.map(p => ({
      "Project Name": p.name,
      "Completed Tasks": p.completedTasks,
      "Total Tasks": p.totalTasks,
      "Progress (%)": p.progress
    }));
    const wsProjects = XLSX.utils.json_to_sheet(projectsData);
    XLSX.utils.book_append_sheet(wb, wsProjects, "Projects");

    XLSX.writeFile(wb, `Taskly_Report_${timeframe.toLowerCase()}.xlsx`);
  };

  if (loading || !mounted) {
    return (
      <div className="p-10 space-y-8 animate-pulse text-center">
         <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-100 dark:border-slate-800">
            <div className="space-y-3">
              <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
              <div className="h-4 w-48 bg-slate-100 dark:bg-slate-900 rounded-md"></div>
            </div>
            <div className="h-12 w-32 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800"></div>
            ))}
         </div>
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-[400px] bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800"></div>
            <div className="h-[400px] bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800"></div>
         </div>
      </div>
    );
  }

  if (!data) return <div className="p-10 text-center">No report data available.</div>;

  const statusData = Object.entries(data.statusBreakdown).map(([name, value]) => ({ name, value }));
  const priorityData = Object.entries(data.priorityBreakdown).map(([name, value]) => ({ name, value }));

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Internal Reports</h1>
          <p className="text-slate-500">Comprehensive overview of projects, tasks, and finances</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto">
            <button
              onClick={() => setTimeframe("WEEKLY")}
              className={`px-3 md:px-4 py-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all ${timeframe === "WEEKLY" ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600" : "text-slate-500 hover:text-slate-700"}`}
            >
              Weekly
            </button>
            <button
              onClick={() => setTimeframe("MONTHLY")}
              className={`px-3 md:px-4 py-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all ${timeframe === "MONTHLY" ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600" : "text-slate-500 hover:text-slate-700"}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setTimeframe("YEARLY")}
              className={`px-3 md:px-4 py-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all ${timeframe === "YEARLY" ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600" : "text-slate-500 hover:text-slate-700"}`}
            >
              Yearly
            </button>
          </div>
          <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl gap-2 h-11 w-full sm:w-auto">
                    <Download className="w-4 h-4" /> Download
                  </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleDownloadPDF} className="gap-2">
                      PDF Document (.pdf)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleDownloadExcel} className="gap-2">
                      Excel Spreadsheet (.xlsx)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleDownloadCSV} className="gap-2">
                      CSV File (.csv)
                  </DropdownMenuItem>
              </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-500/30">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Projects</p>
              <h3 className="text-2xl font-bold">{data.totalProjects}</h3>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/30">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Tasks Completed</p>
              <h3 className="text-2xl font-bold">{data.statusBreakdown["COMPLETED"] || 0}</h3>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-orange-50 dark:bg-orange-900/10 border-orange-100 dark:border-orange-900/30">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-500 text-white rounded-xl shadow-lg shadow-orange-500/30">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Net Profit</p>
              <h3 className="text-2xl font-bold">${data.finance.netProfit.toLocaleString()}</h3>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-purple-50 dark:bg-purple-900/10 border-purple-100 dark:border-purple-900/30">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-500 text-white rounded-xl shadow-lg shadow-purple-500/30">
              <FileBarChart className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Pending Tasks</p>
              <h3 className="text-2xl font-bold">{data.statusBreakdown["PENDING"] || 0}</h3>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-8 border-slate-200 dark:border-slate-800">
          <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
            <PieChartIcon className="w-5 h-5 text-orange-500" /> Task Status Distribution
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            {statusData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-xs font-medium text-slate-500 uppercase">{entry.name}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-8 border-slate-200 dark:border-slate-800">
          <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" /> Project Performance (Progress %)
          </h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.projectPerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} strokeOpacity={0.1} />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "transparent" }} />
                <Bar dataKey="progress" radius={[0, 4, 4, 0]} barSize={20}>
                  {data.projectPerformance.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.progress > 70 ? "#10b981" : entry.progress > 30 ? "#3b82f6" : "#f59e0b"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Performance Table */}
      <Card className="p-0 border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-xl font-bold">Deep Dive: Project Efficiency</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 text-sm">
              <tr>
                <th className="px-6 py-4">Project Name</th>
                <th className="px-6 py-4">Completion</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Tasks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.projectPerformance.map((project) => (
                <tr key={project.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="px-6 py-4 font-bold">{project.name}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold w-8">{project.progress}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {project.progress === 100 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : project.progress === 0 ? (
                        <Clock className="w-4 h-4 text-slate-400" />
                      ) : (
                        <TrendingUp className="w-4 h-4 text-blue-500" />
                      )}
                      <span className="text-sm">{project.progress === 100 ? "Completed" : project.progress > 0 ? "In Progress" : "Starting"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right text-sm font-medium">
                    {project.completedTasks} / {project.totalTasks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
