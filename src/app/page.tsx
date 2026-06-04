"use client";

import useSWR from "swr";
import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  Clock,
  CheckCircle2,
  Users,
  Wallet,
  Calendar,
  Zap,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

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

export default function Dashboard() {
  const { data: session, status } = useSession();
  const { t, primaryColor, language } = useTheme();
  const router = useRouter();
  const role = (session?.user as any)?.role;
  const userName = session?.user?.name || "Admin";
  
  const { data: summaryResponse, isLoading: isSummaryLoading } = useSWR(
    status === "authenticated" && role !== "TEAM_MEMBER" ? "/api/report/summary" : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  const summary = summaryResponse?.data;
  const loading = isSummaryLoading || status === "loading";

  useEffect(() => {
    if (status === "loading") return;
    if (role === 'TEAM_MEMBER') {
      router.push('/tasks');
    }
  }, [role, router, status]);

  // Show skeleton while session is loading OR while fetching data
  if (status === "loading" || loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            <div className="h-4 w-32 bg-slate-100 dark:bg-slate-900 rounded-lg"></div>
          </div>
          <div className="h-14 w-40 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="h-[400px] bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800"></div>
           <div className="h-[400px] lg:col-span-2 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800"></div>
        </div>
      </div>
    );
  }

  if (role === 'TEAM_MEMBER') return null;


  const projectProgressData = [
    { name: "Completed", value: summary?.statusBreakdown["COMPLETED"] || 0 },
    { name: "Pending", value: (summary?.totalTasks || 0) - (summary?.statusBreakdown["COMPLETED"] || 0) },
  ];

  const PIE_COLORS = [primaryColor || "#f97316", "rgba(100, 116, 139, 0.1)"];

  const financeData = [
    { name: "Income", value: summary?.finance.totalIncome || 0, color: "#10b981" },
    { name: "Expense", value: summary?.finance.totalExpense || 0, color: "#ef4444" },
  ];

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            <div className="h-4 w-32 bg-slate-100 dark:bg-slate-900 rounded-lg"></div>
          </div>
          <div className="h-14 w-40 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="h-[400px] bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800"></div>
           <div className="h-[400px] lg:col-span-2 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {language === 'so' ? 'Dashboard-ka' : 'Dashboard'} <span className="text-primary">{language === 'so' ? 'Guudmarka' : 'Overview'}</span>
          </h1>
          <div className="flex items-center gap-2 mt-2 text-slate-500 dark:text-slate-400">
            <Calendar className="w-4 h-4" />
            <span className="text-sm font-medium">
              {new Date().toLocaleDateString(language === 'so' ? "so-SO" : "en-US", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
          <Avatar className="h-10 w-10 ring-2 ring-primary/20">
            <AvatarFallback className="bg-primary text-white font-bold">{userName[0]}</AvatarFallback>
          </Avatar>
          <div className="pr-4">
            <p className="text-xs text-slate-400 font-medium">{t("welcome_back")},</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">{userName}</p>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { 
            label: t("total_tasks"), 
            value: summary?.totalTasks || 0, 
            icon: ClipboardList, 
            color: "blue",
            trend: "+12.5%",
            trendUp: true 
          },
          { 
            label: t("total_projects"), 
            value: summary?.totalProjects || 0, 
            icon: Briefcase, 
            color: "orange",
            trend: "+3.2%",
            trendUp: true 
          },
          { 
            label: t("completed"), 
            value: summary?.statusBreakdown["COMPLETED"] || 0, 
            icon: CheckCircle2, 
            color: "emerald",
            trend: "+24%",
            trendUp: true 
          },
          { 
            label: t("net_profit"), 
            value: `$${summary?.finance.netProfit.toLocaleString() || 0}`, 
            icon: Wallet, 
            color: "rose",
            trend: "-4.1%",
            trendUp: false 
          }
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="relative p-6 border-none shadow-xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden group hover:scale-[1.02] transition-transform">
              <div className="relative z-10">
                <div className={`w-12 h-12 rounded-2xl mb-4 flex items-center justify-center bg-${stat.color}-50 dark:bg-${stat.color}-500/10 transition-colors group-hover:bg-primary group-hover:text-white`}>
                  <stat.icon className={`w-6 h-6 text-${stat.color}-500 transition-colors group-hover:text-white`} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-3xl font-black text-slate-900 dark:text-white">{stat.value}</h3>
                    <div className={`flex items-center gap-1 text-xs font-bold ${stat.trendUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {stat.trendUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {stat.trend}
                    </div>
                  </div>
                </div>
              </div>
              {/* Abstract decorative shape */}
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Task Completion Pie */}
        <Card className="p-8 border-none shadow-xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem] lg:col-span-1 flex flex-col items-center justify-center min-h-[400px]">
          <div className="w-full flex justify-between items-center mb-10">
            <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">{t("task_progress")}</h3>
            <div className="p-2 bg-primary/10 rounded-xl">
              <Zap className="w-5 h-5 text-primary fill-primary" />
            </div>
          </div>
          
          <div className="h-[250px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={projectProgressData}
                  cx="50%"
                  cy="50%"
                  innerRadius={75}
                  outerRadius={100}
                  startAngle={90}
                  endAngle={-270}
                  dataKey="value"
                  paddingAngle={8}
                  cornerRadius={12}
                >
                  {projectProgressData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} stroke="none" />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-5xl font-black text-slate-900 dark:text-white">
                  {summary && summary.totalTasks > 0 ? Math.round((summary.statusBreakdown["COMPLETED"] / summary.totalTasks) * 100) : 0}%
              </span>
              <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 mt-1">Overall</span>
            </div>
          </div>
          <div className="w-full mt-4 flex justify-center gap-6">
             <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary" />
                <span className="text-xs font-bold text-slate-500">{t("completed")}</span>
             </div>
             <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-slate-200 dark:bg-slate-800" />
                <span className="text-xs font-bold text-slate-500">Pending</span>
             </div>
          </div>
        </Card>

        {/* Finance Bar Chart */}
        <Card className="p-8 border-none shadow-xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem] lg:col-span-2">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">{t("financial_overview")}</h3>
              <p className="text-xs text-slate-400 font-medium">Monthly revenue and expenses</p>
            </div>
            <div className="flex gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-black uppercase text-emerald-600">Income</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-50 dark:bg-rose-500/10 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="text-[10px] font-black uppercase text-rose-600">Expense</span>
              </div>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fontWeight: 700, fill: '#94a3b8' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fontWeight: 700, fill: '#94a3b8' }}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(var(--primary-rgb), 0.05)' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontWeight: 800 }}
                />
                <Bar 
                  dataKey="value" 
                  radius={[12, 12, 0, 0]} 
                  barSize={80}
                >
                  {financeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Footer Banner */}
      <Card className="p-10 border-none shadow-2xl bg-primary text-white rounded-[3rem] overflow-hidden relative group">
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="text-center md:text-left">
              <h3 className="text-4xl font-black mb-3 leading-tight">{language === 'so' ? 'Kobci Shaqadaada' : 'Grow Your Workflow'} <br/> {language === 'so' ? 'iyo Kooxdaada maanta.' : 'and Team Today.'}</h3>
              <p className="text-white/80 mb-8 max-w-sm font-medium">Automate your tasks, track finances, and lead your team to success with our advanced management tools.</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-4">
                  <Button className="bg-white text-primary hover:bg-orange-50 font-black rounded-2xl h-14 px-10 shadow-xl shadow-black/10 transition-transform hover:scale-105 active:scale-95">Get Started</Button>
                  <Button variant="ghost" className="text-white hover:bg-white/10 font-bold rounded-2xl h-14 px-8 flex items-center gap-2">
                    <Zap className="w-5 h-5 fill-white" />
                    {t("system_guide")}
                  </Button>
              </div>
            </div>
            <div className="hidden md:block">
              <div className="w-64 h-64 bg-white/10 rounded-[3rem] backdrop-blur-3xl flex items-center justify-center transform rotate-12 group-hover:rotate-6 transition-transform duration-500">
                <Users className="w-32 h-32 text-white/50" />
              </div>
            </div>
          </div>
          {/* Background circles */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl pointer-events-none" />
      </Card>
    </div>
  );
}
