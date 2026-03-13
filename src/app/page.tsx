"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  MoreHorizontal,
  Plus,
  ArrowUpRight,
  Play,
  Pause,
  StopCircle,
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface Summary {
  totalProjects: number;
  totalTasks: number;
  statusBreakdown: Record<string, number>;
  finance: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
  };
}

  import { useSession } from "next-auth/react";
  import { useRouter } from "next/navigation";

  export default function Dashboard() {
    const { data: session } = useSession();
    const router = useRouter();
    const role = (session?.user as any)?.role;
    
    const [summary, setSummary] = useState<Summary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      // If team member, they shouldn't really be here based on sidebar, 
      // but let's redirect them to tasks as it's their main page.
      if (role === 'TEAM_MEMBER') {
          router.push('/tasks');
          return;
      }

      fetch("/api/report/summary")
        .then((res) => res.json())
        .then((json) => {
          if (json.data) setSummary(json.data);
        })
        .finally(() => setLoading(false));
    }, [role, router]);

    if (role === 'TEAM_MEMBER') return null; // Avoid flicker before redirect

    const projectProgressData = [
      { name: "Completed", value: summary?.statusBreakdown["COMPLETED"] || 0 },
      { name: "Pending", value: (summary?.totalTasks || 0) - (summary?.statusBreakdown["COMPLETED"] || 0) },
    ];

    const COLORS = ["#f97316", "#e2e8f0"];

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">General Overview</h1>
        </div>

        {/* Top Stats Cards */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${role === "ADMIN" ? "4" : "2"} gap-6`}>
          <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl bg-blue-50 dark:bg-blue-900/20`}>
                <ClipboardList className={`w-6 h-6 text-blue-600`} />
              </div>
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Total Tasks</p>
            <h3 className="text-3xl font-bold">{summary?.totalTasks || 0}</h3>
          </Card>

          {role === "ADMIN" && (
            <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl bg-orange-50 dark:bg-orange-900/20`}>
                  <Clock className={`w-6 h-6 text-orange-600`} />
                </div>
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Total Projects</p>
              <h3 className="text-3xl font-bold">{summary?.totalProjects || 0}</h3>
            </Card>
          )}

          <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20`}>
                <CheckCircle2 className={`w-6 h-6 text-emerald-600`} />
              </div>
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Completed Tasks</p>
            <h3 className="text-3xl font-bold">{summary?.statusBreakdown["COMPLETED"] || 0}</h3>
          </Card>

          {role === "ADMIN" && (
            <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl bg-rose-50 dark:bg-rose-900/20`}>
                  <ArrowUpRight className={`w-6 h-6 text-rose-600`} />
                </div>
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Net Profit</p>
              <h3 className="text-3xl font-bold text-rose-600">${summary?.finance.netProfit.toLocaleString() || 0}</h3>
            </Card>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-8 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900 flex flex-col items-center justify-center relative">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white absolute top-6 left-8">Task Completion</h3>
              <div className="h-[250px] w-full relative mt-8 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={projectProgressData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={90}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      paddingAngle={5}
                      cornerRadius={10}
                    >
                      {projectProgressData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-4xl font-bold text-slate-900 dark:text-white">
                      {summary && summary.totalTasks > 0 ? Math.round((summary.statusBreakdown["COMPLETED"] / summary.totalTasks) * 100) : 0}%
                  </span>
                  <span className="text-xs text-slate-500">Global Progress</span>
                </div>
              </div>
            </Card>

            <Card className="p-8 border-none shadow-sm rounded-3xl bg-gradient-to-br from-slate-900 to-black text-white overflow-hidden relative">
                <div className="relative z-10">
                  <h3 className="text-2xl font-bold mb-2">Ready to expand?</h3>
                  <p className="text-slate-400 mb-8 max-w-xs">Create new teams and assign managers to streamline your workflow.</p>
                  <div className="flex gap-4">
                      <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 px-8">Quick Action</Button>
                      <Button variant="outline" className="border-slate-700 text-white hover:bg-slate-800 rounded-xl h-12 px-8">View Reports</Button>
                  </div>
                </div>
                <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
                  <Users className="w-64 h-64" />
                </div>
            </Card>
        </div>
      </div>
    );
  }
