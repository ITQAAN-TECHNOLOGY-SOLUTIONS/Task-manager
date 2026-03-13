"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  LayoutGrid,
  List,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  assignee?: { id: string; name: string; email: string };
  project?: { id: string; name: string };
}

interface Project {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [open, setOpen] = useState(false);

  // Form states (because Shadcn Select doesn't work with native FormData easily)
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [status, setStatus] = useState("PENDING");

  const fetchTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      const json = await res.json();
      if (json.data) setTasks(json.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const [projRes, userRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/team")
      ]);
      const projData = await projRes.json();
      const userData = await userRes.json();
      if (projData.data) setProjects(projData.data);
      if (userData.data) setUsers(userData.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchDependencies();
  }, []);

  const handleAddTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const body = {
      title: formData.get("title"),
      description: formData.get("description"),
      dueDate: formData.get("dueDate"),
      projectId,
      assigneeId: assigneeId || null,
      priority,
      status,
    };

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        setOpen(false);
        fetchTasks();
        // Reset form
        setProjectId("");
        setAssigneeId("");
        setPriority("MEDIUM");
        setStatus("PENDING");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to create task");
      }
    } catch (error) {
      console.error(error);
      alert("A network error occurred");
    }
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Active Tasks</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage and track your team's progress</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20 rounded-xl px-6 h-12">
              <Plus className="w-5 h-5 mr-2" />
              New Task
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddTask} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Task Title</label>
                <Input name="title" placeholder="What needs to be done?" required />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Project</label>
                <Select value={projectId} onValueChange={setProjectId} required>
                  <SelectTrigger><SelectValue placeholder="Select Project" /></SelectTrigger>
                  <SelectContent>
                    {projects.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Assign To</label>
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger><SelectValue placeholder="Select Team Member" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {users.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Priority</label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="CRITICAL">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Due Date</label>
                <Input name="dueDate" type="date" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input name="description" placeholder="Optional details..." />
              </div>

              <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600">Create Task</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Task Grid/List */}
      {loading ? (
        <p>Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <Card className="p-20 text-center border-dashed border-2 border-slate-200 dark:border-slate-800">
          <Circle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-400">No tasks found yet</h2>
          <p className="text-slate-500 mt-2">Create your first task to get started!</p>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {tasks.map((task, index) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900 hover:shadow-md transition-shadow cursor-pointer group">
                <div className="flex justify-between items-start mb-4">
                  <Badge variant="outline" className={`rounded-xl px-3 py-1 font-medium border`}>
                    {task.priority}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </div>
                
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 line-clamp-1">{task.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 line-clamp-2">
                    {task.project?.name && <span className="text-orange-500 font-bold block mb-1">[{task.project.name}]</span>}
                    {task.description}
                </p>
                
                <div className="flex items-center gap-4 mb-6">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="w-3.5 h-3.5" />
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No date"}
                    </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    {task.assignee ? (
                        <>
                            <Avatar className="w-8 h-8">
                                <AvatarFallback>{task.assignee.name[0]}</AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium">{task.assignee.name}</span>
                        </>
                    ) : (
                        <span className="text-xs text-slate-400 italic">Unassigned</span>
                    )}
                  </div>
                   <Badge className={`rounded-full px-3 py-1 border`}>
                       {task.status}
                   </Badge>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <p>List view coming soon...</p>
      )}
    </div>
  );
}
