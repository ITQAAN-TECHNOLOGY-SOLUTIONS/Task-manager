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
  Check,
  Pencil,
  Trash2,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";
import { TaskDetailModal } from "@/components/TaskDetailModal";


interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  assignee?: { id: string; name: string; email: string };
  assigneeId?: string;
  project?: { id: string; name: string };
  projectId?: string;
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
    const { data: session, status: sessionStatus } = useSession();
    const role = (session?.user as any)?.role;
    const currentUserId = (session?.user as any)?.id;

    const [tasks, setTasks] = useState<Task[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    // Form states
    const [projectId, setProjectId] = useState("");
    const [assigneeId, setAssigneeId] = useState("");
    const [priority, setPriority] = useState("MEDIUM");
    const [status, setStatus] = useState("PENDING");
    
    // For Team Member Status Updates
    const [pendingStatus, setPendingStatus] = useState<Record<string, string>>({});
    const [updatingStatus, setUpdatingStatus] = useState<Record<string, boolean>>({});

    // For Task Detail / Comments Modal
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const fetchTasks = async () => {
      try {
        const res = await fetch("/api/tasks");
        const json = await res.json();
        if (res.ok) {
          setTasks(json.data);
        } else {
          toast.error(json.error || "Failed to fetch tasks");
        }
      } catch (error) {
        console.error(error);
        toast.error("Failed to connect to the server");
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
      if (sessionStatus === "loading") return;
      setLoading(true);
      Promise.all([fetchTasks(), fetchDependencies()]).finally(() => setLoading(false));
    }, [role, sessionStatus]);

    const handleAddTask = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setCreating(true);
      const formData = new FormData(e.currentTarget);
      const body = {
        title: formData.get("title"),
        description: formData.get("description"),
        dueDate: formData.get("dueDate"),
        projectId: projectId === "none" || projectId === "" ? null : projectId,
        assigneeId: assigneeId === "none" ? null : assigneeId,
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
          toast.success("Task created!");
          setOpen(false);
          fetchTasks();
          resetForm();
        } else {
          const json = await res.json();
          toast.error(json.error || "Failed to create task");
        }
      } catch (error) {
        toast.error("Network error");
      } finally {
        setCreating(false);
      }
    };

    const handleEditTask = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!editingTask) return;
      setCreating(true);
      const formData = new FormData(e.currentTarget);
      const body = {
        title: formData.get("title"),
        description: formData.get("description"),
        dueDate: formData.get("dueDate"),
        projectId: projectId === "none" || projectId === "" ? null : projectId,
        assigneeId: assigneeId === "none" ? null : assigneeId,
        priority,
        status,
      };

      try {
        const res = await fetch(`/api/tasks/${editingTask.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
          headers: { "Content-Type": "application/json" },
        });
        if (res.ok) {
          toast.success("Task updated!");
          setEditOpen(false);
          setEditingTask(null);
          fetchTasks();
          resetForm();
        } else {
          const json = await res.json();
          toast.error(json.error || "Failed to update task");
        }
      } catch (error) {
        toast.error("Network error");
      } finally {
        setCreating(false);
      }
    };

    const handleDeleteTask = async (id: string) => {
      if (!confirm("Are you sure you want to delete this task?")) return;
      try {
        const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
        if (res.ok) {
          toast.success("Task deleted");
          fetchTasks();
        } else {
          toast.error("Failed to delete task");
        }
      } catch (error) {
        toast.error("Network error");
      }
    };

    const handleUpdateStatus = async (taskId: string, newStatus: string) => {
        try {
            const res = await fetch(`/api/tasks/${taskId}`, {
                method: "PATCH",
                body: JSON.stringify({ status: newStatus }),
                headers: { "Content-Type": "application/json" },
            });
            if (res.ok) {
                toast.success("Status updated!");
                fetchTasks();
            } else {
                toast.error("Failed to update status");
            }
        } catch (error) {
            toast.error("Network error");
        }
    };

    const resetForm = () => {
        setProjectId("");
        setAssigneeId("");
        setPriority("MEDIUM");
        setStatus("PENDING");
    };

    return (
      <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Active Tasks</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
                {role === "TEAM_MEMBER" ? "Tasks assigned to you" : "Manage and track your team's progress"}
            </p>
          </div>
          {role !== "TEAM_MEMBER" && (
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
                  
                  {role === "ADMIN" && (
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Project</label>
                        <Select value={projectId} onValueChange={setProjectId}>
                        <SelectTrigger><SelectValue placeholder="Select Project (Optional)" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No Project</SelectItem>
                            {projects.map(p => (
                            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                    </div>
                  )}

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

                  <Button type="submit" disabled={creating} className="w-full bg-orange-500 hover:bg-orange-600">
                    {creating ? "Creating..." : "Create Task"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Task Grid/List */}
        {(sessionStatus === "loading" || loading) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map((i) => (
              <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-4 border border-slate-100 dark:border-slate-800">
                <div className="flex justify-between">
                  <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded-full" />
                  <div className="h-6 w-16 bg-slate-100 dark:bg-slate-800 rounded-full" />
                </div>
                <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-700 rounded-lg" />
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-lg" />
                <div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                  <div className="h-8 w-8 bg-slate-100 dark:bg-slate-800 rounded-full" />
                  <div className="h-6 w-24 bg-slate-100 dark:bg-slate-800 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <Card className="p-20 text-center border-dashed border-2 border-slate-200 dark:border-slate-800 rounded-3xl">
            <Circle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-400">No tasks found yet</h2>
            <p className="text-slate-500 mt-2">
                {role === "TEAM_MEMBER" ? "You don't have any tasks assigned." : "Create your first task to get started!"}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {tasks.map((task, index) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900 hover:shadow-md transition-shadow group relative cursor-pointer" onClick={() => { setSelectedTask(task); setDetailOpen(true); }}>
                    {(role === "ADMIN" || role === "MANAGER") && (
                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-50" onClick={(e) => { e.stopPropagation(); setEditingTask(task); setProjectId(task.project?.id || ""); setAssigneeId(task.assignee?.id || "none"); setPriority(task.priority); setStatus(task.status); setEditOpen(true); }}>
                                <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}>
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </div>
                    )}
                  
                  <div className="mb-4 flex items-center justify-between">
                    <Badge variant="outline" className={`rounded-xl px-3 py-1 font-medium border text-[10px]`}>
                      {task.priority}
                    </Badge>
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedTask(task); setDetailOpen(true); }}
                      className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-orange-500 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Comments</span>
                    </button>
                  </div>
                  
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 line-clamp-1">{task.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 line-clamp-2">
                      {task.project?.name && <span className="text-orange-500 font-bold block mb-1">[{task.project.name.toUpperCase()}]</span>}
                      {task.description || "No description provided."}
                  </p>
                  
                  <div className="flex items-center gap-4 mb-6">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-blue-500" />
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No date set"}
                      </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      {task.assignee ? (
                          <>
                              <Avatar className="w-8 h-8 ring-2 ring-white dark:ring-slate-800">
                                  <AvatarFallback className="bg-slate-100 text-[10px]">{task.assignee.name[0]}</AvatarFallback>
                              </Avatar>
                              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">{task.assignee.name}</span>
                          </>
                      ) : (
                          <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                      )}
                    </div>
                    {role === "TEAM_MEMBER" ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Select 
                          value={pendingStatus[task.id] || task.status} 
                          onValueChange={(val) => setPendingStatus(prev => ({ ...prev, [task.id]: val }))}
                        >
                            <SelectTrigger className="w-[110px] h-8 text-[10px] rounded-full border-slate-200">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="PENDING">Pending</SelectItem>
                                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                <SelectItem value="COMPLETED">Completed</SelectItem>
                            </SelectContent>
                        </Select>
                        {(pendingStatus[task.id] && pendingStatus[task.id] !== task.status) && (
                          <Button 
                            size="icon" 
                            className="h-8 w-8 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full transition-all animate-in zoom-in"
                            disabled={updatingStatus[task.id]}
                            onClick={async (e) => {
                              e.stopPropagation();
                              setUpdatingStatus(prev => ({ ...prev, [task.id]: true }));
                              await handleUpdateStatus(task.id, pendingStatus[task.id]);
                              setUpdatingStatus(prev => ({ ...prev, [task.id]: false }));
                              setPendingStatus(prev => {
                                const next = { ...prev };
                                delete next[task.id];
                                return next;
                              });
                            }}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ) : (
                        <Badge className={`rounded-full px-3 py-1 border text-[10px] uppercase font-bold tracking-wider ${
                            task.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                            task.status === 'IN_PROGRESS' ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                            'bg-slate-50 text-slate-600 border-slate-100'
                        }`}>
                            {task.status}
                        </Badge>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Edit Task Dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Task</DialogTitle>
            </DialogHeader>
            {editingTask && (
                <form onSubmit={handleEditTask} className="space-y-4 pt-4">
                    <div className="space-y-2">
                    <label className="text-sm font-medium">Task Title</label>
                    <Input name="title" defaultValue={editingTask.title} required />
                    </div>
                    
                    {role === "ADMIN" && (
                        <div className="space-y-2">
                        <label className="text-sm font-medium">Project</label>
                        <Select value={projectId || "none"} onValueChange={setProjectId}>
                            <SelectTrigger><SelectValue placeholder="Select Project (Optional)" /></SelectTrigger>
                            <SelectContent>
                            <SelectItem value="none">No Project</SelectItem>
                            {projects.map(p => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        </div>
                    )}

                    <div className="space-y-2">
                    <label className="text-sm font-medium">Assign To</label>
                    <Select value={assigneeId} onValueChange={setAssigneeId}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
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
                    <Input name="dueDate" type="date" defaultValue={editingTask.dueDate ? new Date(editingTask.dueDate).toISOString().split('T')[0] : ""} />
                    </div>

                    <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Input name="description" defaultValue={editingTask.description || ""} />
                    </div>

                    <Button type="submit" disabled={creating} className="w-full bg-orange-500 hover:bg-orange-600">
                    {creating ? "Updating..." : "Update Task"}
                    </Button>
                </form>
            )}
          </DialogContent>
        </Dialog>

        {/* Task Detail & Comments Modal */}
        <TaskDetailModal
          task={selectedTask}
          open={detailOpen}
          onClose={() => { setDetailOpen(false); setSelectedTask(null); }}
        />
      </div>
    );
}
