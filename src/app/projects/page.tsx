"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Search,
  Filter,
  Grid3x3,
  List,
  MoreVertical,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  budget: number;
  client?: { name: string };
  _count: { tasks: number };
}

interface Client {
  id: string;
  name: string;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [open, setOpen] = useState(false);

  // Form state
  const [clientId, setClientId] = useState("");

  const fetchProjects = async () => {
    try {
      const res = await fetch(`/api/projects?q=${searchTerm}`);
      const json = await res.json();
      if (json.data) setProjects(json.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const res = await fetch("/api/clients");
      const json = await res.json();
      if (json.data) setClients(json.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchProjects();
    fetchClients();
  }, [searchTerm]);

  const handleAddProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const body = {
      name: formData.get("name"),
      description: formData.get("description"),
      budget: formData.get("budget"),
      clientId: clientId === "none" ? null : clientId,
    };

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        setOpen(false);
        fetchProjects();
        setClientId("");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to create project");
      }
    } catch (error) {
      console.error(error);
      alert("A network error occurred");
    }
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Projects</h1>
          <p className="text-slate-500">Manage and track your project portfolio</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2 h-12 px-6 rounded-xl shadow-lg shadow-orange-500/30">
              <Plus className="w-5 h-5" /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start New Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddProject} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Project Name</label>
                <Input name="name" placeholder="Enter project name..." required />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Assign to Client</label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger><SelectValue placeholder="Select Client (Optional)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Client</SelectItem>
                    {clients.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Budget (USD)</label>
                <Input name="budget" type="number" step="0.01" placeholder="0.00" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input name="description" placeholder="Short summary of the project..." />
              </div>

              <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 h-10">Initialize Project</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Search projects..."
          className="pl-10 h-12 rounded-xl"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p>Loading projects...</p>
        ) : projects.length === 0 ? (
          <p>No projects found.</p>
        ) : (
          projects.map((project) => (
            <Card key={project.id} className="p-6 hover:shadow-xl transition-all border-slate-200 dark:border-slate-800 group">
              <div className="flex justify-between items-start mb-6">
                 <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                    <TrendingUp className="w-7 h-7" />
                 </div>
                 <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-none">
                    {project.status}
                 </Badge>
              </div>

              <h3 className="text-xl font-bold mb-2 group-hover:text-orange-500 transition-colors uppercase tracking-tight">{project.name}</h3>
              {project.client?.name && (
                <p className="text-xs font-bold text-blue-500 mb-1">CLIENT: {project.client.name}</p>
              )}
              <p className="text-sm text-slate-500 mb-6 line-clamp-2">{project.description || "No description provided."}</p>

              <div className="space-y-4 mb-6">
                 <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Tasks</span>
                    <span className="font-bold">{project._count.tasks} total</span>
                 </div>
                 <Progress value={Math.min(project._count.tasks * 10, 100)} className="h-2" />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                 <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span className="text-xs text-slate-500">Live Project</span>
                 </div>
                 <div className="text-right">
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Budget</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">${project.budget?.toLocaleString() || "0"}</p>
                 </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
