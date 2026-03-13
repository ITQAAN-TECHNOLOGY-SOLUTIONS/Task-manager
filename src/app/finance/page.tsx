"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Download,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface FinanceRecord {
  id: string;
  amount: number;
  type: string;
  description: string;
  date: string;
  client?: { name: string };
  project?: { name: string };
}

interface Project { id: string; name: string }

export default function FinancePage() {
  const [data, setData] = useState<FinanceRecord[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [open, setOpen] = useState(false);

  // Form states
  const [type, setType] = useState("INCOME");
  const [projectId, setProjectId] = useState("");

  const fetchFinances = async () => {
    try {
      const res = await fetch("/api/finances");
      const json = await res.json();
      if (json.data) {
        setData(json.data);
        const income = json.data
          .filter((f: any) => f.type === "INCOME")
          .reduce((s: number, f: any) => s + f.amount, 0);
        const expense = json.data
          .filter((f: any) => f.type === "EXPENSE")
          .reduce((s: number, f: any) => s + f.amount, 0);
        setSummary({ income, expense });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const res = await fetch("/api/projects");
      const json = await res.json();
      if (json.data) setProjects(json.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchFinances();
    fetchDependencies();
  }, []);

  const handleAddRecord = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const body = {
      amount: formData.get("amount"),
      description: formData.get("description"),
      date: formData.get("date"),
      type,
      projectId: projectId === "none" ? null : projectId,
    };

    try {
      const res = await fetch("/api/finances", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        setOpen(false);
        fetchFinances();
      } else {
        const error = await res.json();
        alert(error.error || "Failed. Finance is restricted to ADMIN users.");
      }
    } catch (error) {
      console.error(error);
      alert("Verification failed");
    }
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Finance Management</h1>
          <p className="text-slate-500">Track your business income and expenses</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2 h-12 px-6 rounded-xl">
              <Plus className="w-4 h-4" /> Add Record
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Financial Record</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddRecord} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount (USD)</label>
                <Input name="amount" type="number" step="0.01" placeholder="0.00" required />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Transaction Type</label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INCOME">Income / Revenue</SelectItem>
                    <SelectItem value="EXPENSE">Expense / Cost</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Link to Project</label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger><SelectValue placeholder="Select Project (Optional)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Project Association</SelectItem>
                    {projects.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input name="description" placeholder="What is this for?" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Date</label>
                <Input name="date" type="date" />
              </div>

              <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 h-10">Save Financial Record</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50 rounded-3xl">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-emerald-500 rounded-2xl text-white">
              <ArrowUpRight className="w-6 h-6" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mb-1">Total Income</p>
          <h2 className="text-3xl font-bold text-emerald-600">${summary.income.toLocaleString()}</h2>
        </Card>

        <Card className="p-6 bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/50 rounded-3xl">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-rose-500 rounded-2xl text-white">
              <ArrowDownRight className="w-6 h-6" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mb-1">Total Expenses</p>
          <h2 className="text-3xl font-bold text-rose-600">${summary.expense.toLocaleString()}</h2>
        </Card>

        <Card className="p-6 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/50 shadow-xl shadow-blue-500/5 rounded-3xl">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-500 rounded-2xl text-white">
              <Wallet className="w-6 h-6" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mb-1">Net Balance</p>
          <h2 className="text-3xl font-bold text-blue-600">${(summary.income - summary.expense).toLocaleString()}</h2>
        </Card>
      </div>

      {/* History Table */}
      <Card className="p-0 overflow-hidden border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <h3 className="text-lg font-bold">Transaction History</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2 rounded-xl">
              <Filter className="w-4 h-4" /> Filter
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 text-sm">
              <tr>
                <th className="px-6 py-4 font-medium uppercase tracking-widest text-[10px]">Date</th>
                <th className="px-6 py-4 font-medium uppercase tracking-widest text-[10px]">Description</th>
                <th className="px-6 py-4 font-medium uppercase tracking-widest text-[10px]">Type</th>
                <th className="px-6 py-4 font-medium text-right uppercase tracking-widest text-[10px]">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-400">Loading transactions...</td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-400">No transactions found.</td>
                </tr>
              ) : (
                data.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 text-sm whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {new Date(record.date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900 dark:text-white">{record.description || "Uncategorized"}</p>
                      {record.project?.name && (
                        <p className="text-[10px] font-bold text-orange-500 uppercase">PROJECT: {record.project.name}</p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={record.type === "INCOME" ? "success" : "destructive"} className="rounded-xl px-3">
                        {record.type}
                      </Badge>
                    </td>
                    <td className={`px-6 py-4 text-right font-bold text-lg ${record.type === "INCOME" ? "text-emerald-600" : "text-rose-600"}`}>
                      {record.type === "INCOME" ? "" : "-"}${record.amount.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
